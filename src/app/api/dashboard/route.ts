import { NextResponse } from "next/server";
import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
} from "@/lib/db";
import { ACTIVE_GEMINI_MODEL } from "@/lib/gemini";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";
import type { ApiResponse, DashboardResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data: DashboardResponse = {
      ...buildDashboardResponse({
        barangayName: BARANGAY_NAME,
        fiscalYear: FISCAL_YEAR,
        ordinanceRef: BASE_ORDINANCE_REF,
        budgetLines: getBudgetLines(),
        vouchers: getVouchers(),
        ledgerDocs: getLedgerDocuments(),
        bfdpItems: getBfdpItems(),
        tamperedDocIds: getTamperedDocIds(),
      }),
      geminiModel: ACTIVE_GEMINI_MODEL,
    };
    const body: ApiResponse<DashboardResponse> = {
      success: true,
      data,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to load dashboard",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
