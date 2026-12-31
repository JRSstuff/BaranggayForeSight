import fs from "node:fs";
import { NextResponse } from "next/server";
import { getEvidenceRecord } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const record = getEvidenceRecord(id);
    if (!record) {
      return NextResponse.json(
        { success: false, data: null, error: "Evidence record not found" },
        { status: 404 }
      );
    }
    if (record.cloudUrl) {
      return NextResponse.redirect(record.cloudUrl);
    }
    if (!record.localPath || !fs.existsSync(record.localPath)) {
      return NextResponse.json(
        { success: false, data: null, error: "Evidence file missing from local vault" },
        { status: 404 }
      );
    }
    const bytes = fs.readFileSync(record.localPath);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": record.mimeType || "application/octet-stream",
        "Cache-Control": "private, max-age=3600",
        "X-Evidence-SHA256": record.sha256,
        "X-Storage-Mode": record.storageMode,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: err instanceof Error ? err.message : "Failed to read evidence file",
      },
      { status: 500 }
    );
  }
}
