import { NextResponse } from "next/server";
import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
  resetDatabase,
} from "@/lib/db";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";
import type { ApiResponse, DashboardResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    resetDatabase();
    const dashboard = buildDashboardResponse({
      barangayName: BARANGAY_NAME,
      fiscalYear: FISCAL_YEAR,
      ordinanceRef: BASE_ORDINANCE_REF,
      budgetLines: getBudgetLines(),
      vouchers: getVouchers(),
      ledgerDocs: getLedgerDocuments(),
      bfdpItems: getBfdpItems(),
      tamperedDocIds: getTamperedDocIds(),
    });

    const body: ApiResponse<{
      reset: true;
      timestamp: string;
      dashboard: DashboardResponse;
    }> = {
      success: true,
      data: { reset: true, timestamp: new Date().toISOString(), dashboard },
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to reset database",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
