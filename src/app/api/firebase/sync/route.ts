import { NextResponse } from "next/server";
import { syncLedgerToFirestore } from "@/lib/firebase-server";
import type { ApiResponse, FirebaseSyncSummary } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const raw = (await request.json().catch(() => ({}))) as {
      offlineMode?: boolean;
    };
    const summary = await syncLedgerToFirestore(Boolean(raw.offlineMode));
    const body: ApiResponse<FirebaseSyncSummary> = {
      success: true,
      data: summary,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Firebase sync failed",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
