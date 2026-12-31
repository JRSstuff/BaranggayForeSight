import { NextResponse } from "next/server";
import { buildSheetsCsv, type SheetsExportType } from "@/lib/workspace-export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set<SheetsExportType>([
  "budget",
  "vouchers",
  "reconciliation",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawType = (searchParams.get("type") || "budget") as SheetsExportType;
    const type: SheetsExportType = ALLOWED_TYPES.has(rawType)
      ? rawType
      : "budget";

    const { filename, csv } = buildSheetsCsv(type);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: err instanceof Error ? err.message : "CSV export failed",
      },
      { status: 500 }
    );
  }
}
