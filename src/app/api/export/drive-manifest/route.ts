import { NextResponse } from "next/server";
import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
} from "@/lib/db";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";
import { buildDriveArchiveManifest } from "@/lib/workspace-export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const docs = getLedgerDocuments();
    const dashboard = buildDashboardResponse({
      barangayName: BARANGAY_NAME,
      fiscalYear: FISCAL_YEAR,
      ordinanceRef: BASE_ORDINANCE_REF,
      budgetLines: getBudgetLines(),
      vouchers: getVouchers(),
      ledgerDocs: docs,
      bfdpItems: getBfdpItems(),
      tamperedDocIds: getTamperedDocIds(),
    });

    const manifest = buildDriveArchiveManifest(dashboard, docs);
    return new NextResponse(JSON.stringify(manifest, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="barangayforesight-drive-manifest.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: err instanceof Error ? err.message : "Manifest export failed",
      },
      { status: 500 }
    );
  }
}
