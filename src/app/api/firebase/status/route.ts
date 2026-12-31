import { NextResponse } from "next/server";
import { probeFirebaseServices } from "@/lib/firebase-server";
import type { ApiResponse, FirebaseServiceStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const offlineMode = searchParams.get("offline") === "true";
    const status = await probeFirebaseServices(offlineMode);
    const body: ApiResponse<FirebaseServiceStatus> = {
      success: true,
      data: status,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to check Firebase status",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
