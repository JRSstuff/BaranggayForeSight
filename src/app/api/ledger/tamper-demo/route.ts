import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getLedgerDocuments,
  getTamperedDocIds,
  restoreTamperedDocument,
  tamperDocumentForDemo,
} from "@/lib/db";
import { verifyLedgerChain } from "@/lib/rules-engine";
import type { ApiResponse, LedgerVerificationResult } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TamperDemoSchema = z.object({
  action: z.enum(["tamper", "restore"]).optional(),
  docId: z.string().trim().min(2).max(80).optional(),
});

export async function POST(request: Request) {
  try {
    let payload: unknown = {};
    try {
      const text = await request.text();
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = {};
    }

    const parsed = TamperDemoSchema.safeParse(payload);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const docId = parsed.data.docId ?? "DOC-BFR-Q2";
    const action = parsed.data.action ?? "tamper";

    if (action === "restore") {
      restoreTamperedDocument(parsed.data.docId);
    } else {
      tamperDocumentForDemo(docId);
    }

    const verification = verifyLedgerChain(getLedgerDocuments());
    const body: ApiResponse<{
      action: "tamper" | "restore";
      docId: string;
      tamperedDocIds: string[];
      verification: LedgerVerificationResult;
    }> = {
      success: true,
      data: {
        action,
        docId,
        tamperedDocIds: getTamperedDocIds(),
        verification,
      },
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Tamper demo action failed",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
