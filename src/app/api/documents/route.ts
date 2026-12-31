import { NextResponse } from "next/server";
import { z } from "zod";
import { addLedgerDocument } from "@/lib/db";
import { uploadEvidenceScan } from "@/lib/firebase-server";
import { redactPii } from "@/lib/privacy";
import type {
  ApiResponse,
  EvidenceStorageMode,
  LedgerDocument,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateDocumentSchema = z.object({
  docCode: z.string().trim().min(2).max(80),
  title: z.string().trim().min(3).max(200),
  docType: z.enum([
    "ORDINANCE",
    "SUPPLEMENTAL_BUDGET",
    "BFR_ANNEX7",
    "BFDP",
    "BDRRMF",
    "IRA_DISCLOSURE",
    "CANVASS_PR",
    "VOUCHER",
    "INCOMING_MEMO",
  ]),
  office: z.string().trim().min(2).max(80),
  preparedByRole: z.string().trim().min(2).max(80),
  approvedByRole: z.string().trim().min(2).max(80).optional(),
  period: z.string().trim().min(2).max(40),
  version: z.number().int().positive().optional(),
  parentId: z.string().trim().max(80).nullable().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  payloadObj: z.record(z.string(), z.unknown()).optional(),
  notes: z.string().max(4_000).optional(),
  amount: z.number().finite().min(0).max(1_000_000_000).optional(),
  piiRedacted: z.boolean().optional(),
  aiStatus: z.enum(["NONE", "GEMINI_FLASH", "OFFLINE_FALLBACK"]).optional(),
  fileName: z.string().max(180).optional(),
  mimeType: z.string().max(120).optional(),
  base64Data: z.string().max(12_000_000).optional(),
  offlineMode: z.boolean().optional(),
});

function sanitizeRecordStrings(obj: Record<string, unknown>): {
  sanitized: Record<string, unknown>;
  wasRedacted: boolean;
} {
  let wasRedacted = false;
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === "string") {
      const res = redactPii(value);
      sanitized[key] = res.redactedText;
      if (res.wasRedacted) wasRedacted = true;
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) => {
        if (typeof item === "string") {
          const res = redactPii(item);
          if (res.wasRedacted) wasRedacted = true;
          return res.redactedText;
        }
        return item;
      });
    } else {
      sanitized[key] = value;
    }
  }
  return { sanitized, wasRedacted };
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = CreateDocumentSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const titleCheck = redactPii(parsed.data.title);
    const notesCheck = redactPii(parsed.data.notes ?? "");
    const basePayload: Record<string, unknown> = {
      ...(parsed.data.payloadObj ?? parsed.data.payload ?? {}),
      ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
      ...(parsed.data.notes !== undefined
        ? { notes: notesCheck.redactedText }
        : {}),
    };
    const { sanitized, wasRedacted: payloadRedacted } =
      sanitizeRecordStrings(basePayload);

    const wasRedacted =
      Boolean(parsed.data.piiRedacted) ||
      titleCheck.wasRedacted ||
      notesCheck.wasRedacted ||
      payloadRedacted;

    let evidenceUrl: string | null = null;
    let evidenceSha256: string | null = null;
    let evidenceStorage: EvidenceStorageMode | null = null;
    let evidenceMimeType: string | null = null;

    if (parsed.data.base64Data && parsed.data.mimeType) {
      const uploadRes = await uploadEvidenceScan({
        docCode: parsed.data.docCode,
        fileName: parsed.data.fileName ?? `${parsed.data.docCode}.jpg`,
        mimeType: parsed.data.mimeType,
        base64Data: parsed.data.base64Data,
        wasRedacted,
        offlineMode: Boolean(parsed.data.offlineMode),
      });
      evidenceUrl = uploadRes.url;
      evidenceSha256 = uploadRes.sha256;
      evidenceStorage = uploadRes.storageMode;
      evidenceMimeType = uploadRes.mimeType;
    }

    const doc = addLedgerDocument({
      docCode: parsed.data.docCode,
      title: titleCheck.redactedText,
      docType: parsed.data.docType,
      office: parsed.data.office,
      preparedByRole: parsed.data.preparedByRole,
      approvedByRole: parsed.data.approvedByRole ?? "Punong Barangay",
      period: parsed.data.period,
      version: parsed.data.version ?? 1,
      parentId: parsed.data.parentId ?? null,
      payload: sanitized,
      piiRedacted: wasRedacted,
      aiStatus: parsed.data.aiStatus ?? "NONE",
      evidenceUrl,
      evidenceSha256,
      evidenceStorage,
      evidenceMimeType,
    });

    const body: ApiResponse<LedgerDocument> = {
      success: true,
      data: doc,
      error: null,
    };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to save document",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
