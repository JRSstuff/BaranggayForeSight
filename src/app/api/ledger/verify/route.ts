import { NextResponse } from "next/server";
import { getLedgerDocuments } from "@/lib/db";
import { verifyLedgerChain } from "@/lib/rules-engine";
import type { ApiResponse, LedgerVerificationResult } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const verification = verifyLedgerChain(getLedgerDocuments());
    const body: ApiResponse<LedgerVerificationResult> = {
      success: true,
      data: verification,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to verify ledger",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
