import { NextResponse } from "next/server";
import { getLedgerDocuments, getTamperedDocIds } from "@/lib/db";
import { verifyLedgerChain } from "@/lib/rules-engine";
import type {
  ApiResponse,
  LedgerDocument,
  LedgerVerificationResult,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const docs = getLedgerDocuments();
    const verification = verifyLedgerChain(docs);
    const byId = new Map(verification.results.map((r) => [r.id, r]));
    const enriched: LedgerDocument[] = docs.map((doc) => {
      const check = byId.get(doc.id);
      return {
        ...doc,
        verified: check?.valid ?? false,
        recomputedHash: check?.recomputedHash,
        chainValid: verification.chainValid,
      };
    });

    const body: ApiResponse<{
      documents: LedgerDocument[];
      verification: LedgerVerificationResult;
      tamperedDocIds: string[];
    }> = {
      success: true,
      data: {
        documents: enriched,
        verification,
        tamperedDocIds: getTamperedDocIds(),
      },
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to load ledger",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
