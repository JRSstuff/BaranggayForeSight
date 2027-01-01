import { NextResponse } from "next/server";
import { z } from "zod";
import { addLedgerDocument } from "@/lib/db";
import { uploadEvidenceScan } from "@/lib/firebase-server";
import { redactDeep, redactPii } from "@/lib/privacy";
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
  attestedNoPii: z.boolean().optional(),
  offlineMode: z.boolean().optional(),
});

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

    const docCodeCheck = redactPii(parsed.data.docCode);
    const titleCheck = redactPii(parsed.data.title);
    const officeCheck = redactPii(parsed.data.office);
    const preparedByCheck = redactPii(parsed.data.preparedByRole);
    const approvedByCheck = redactPii(
      parsed.data.approvedByRole ?? "Punong Barangay"
    );
    const periodCheck = redactPii(parsed.data.period);
    const fileNameCheck = redactPii(
      parsed.data.fileName ?? `${docCodeCheck.redactedText}.jpg`
    );
    const notesCheck = redactPii(parsed.data.notes ?? "");
    const basePayload: Record<string, unknown> = {
      ...(parsed.data.payloadObj ?? parsed.data.payload ?? {}),
      ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
      ...(parsed.data.notes !== undefined
        ? { notes: notesCheck.redactedText }
        : {}),
    };
    const { value: sanitized, wasRedacted: payloadRedacted } =
      redactDeep(basePayload);

    const wasRedacted =
      Boolean(parsed.data.piiRedacted) ||
      docCodeCheck.wasRedacted ||
      titleCheck.wasRedacted ||
      officeCheck.wasRedacted ||
      preparedByCheck.wasRedacted ||
      approvedByCheck.wasRedacted ||
      periodCheck.wasRedacted ||
      (parsed.data.fileName !== undefined && fileNameCheck.wasRedacted) ||
      notesCheck.wasRedacted ||
      payloadRedacted;

    let evidenceUrl: string | null = null;
    let evidenceSha256: string | null = null;
    let evidenceStorage: EvidenceStorageMode | null = null;
    let evidenceMimeType: string | null = null;

    if (parsed.data.base64Data && parsed.data.mimeType) {
      const uploadRes = await uploadEvidenceScan({
        docCode: docCodeCheck.redactedText,
        fileName: fileNameCheck.redactedText,
        mimeType: parsed.data.mimeType,
        base64Data: parsed.data.base64Data,
        wasRedacted,
        cloudAllowed: Boolean(parsed.data.attestedNoPii),
        offlineMode: Boolean(parsed.data.offlineMode),
      });
      evidenceUrl = uploadRes.url;
      evidenceSha256 = uploadRes.sha256;
      evidenceStorage = uploadRes.storageMode;
      evidenceMimeType = uploadRes.mimeType;
    }

    const doc = addLedgerDocument({
      docCode: docCodeCheck.redactedText,
      title: titleCheck.redactedText,
      docType: parsed.data.docType,
      office: officeCheck.redactedText,
      preparedByRole: preparedByCheck.redactedText,
      approvedByRole: approvedByCheck.redactedText,
      period: periodCheck.redactedText,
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
