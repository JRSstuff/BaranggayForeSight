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
import type { ApiResponse, CalendarDeadline } from "@/lib/types";
import {
  buildCalendarIcs,
  getStatutoryCalendarDeadlines,
} from "@/lib/workspace-export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "ics" ? "ics" : "json";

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

    const deadlines = getStatutoryCalendarDeadlines(dashboard);

    if (format === "ics") {
      const ics = buildCalendarIcs(deadlines);
      return new NextResponse(ics, {
        status: 200,
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="barangayforesight-deadlines-2026.ics"',
          "Cache-Control": "no-store",
        },
      });
    }

    const body: ApiResponse<CalendarDeadline[]> = {
      success: true,
      data: deadlines,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Calendar export failed",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
