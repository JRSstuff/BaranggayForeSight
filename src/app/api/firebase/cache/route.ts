import { NextResponse } from "next/server";
import { clearLocalAiCache } from "@/lib/db";
import type { ApiResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE() {
  try {
    const cleared = clearLocalAiCache();
    const body: ApiResponse<{ cleared: number }> = {
      success: true,
      data: { cleared },
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to clear AI cache",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
