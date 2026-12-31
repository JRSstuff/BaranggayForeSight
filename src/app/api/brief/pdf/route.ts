import { NextResponse } from "next/server";
import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
} from "@/lib/db";
import { generateBriefWithGemini } from "@/lib/gemini";
import { generateExecutiveBriefPdf } from "@/lib/pdf";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";
import type { BriefLanguage, OfficialRole } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_LANGS = new Set<BriefLanguage>(["en", "ceb", "tl"]);
const VALID_ROLES = new Set<OfficialRole>([
  "Punong Barangay",
  "Barangay Treasurer",
  "Barangay Secretary",
  "BAC Chair",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const offline = searchParams.get("offline") === "true";
    const rawLang = searchParams.get("lang") as BriefLanguage | null;
    const lang: BriefLanguage =
      rawLang && VALID_LANGS.has(rawLang) ? rawLang : "en";
    const rawRole = searchParams.get("role") as OfficialRole | null;
    const role: OfficialRole =
      rawRole && VALID_ROLES.has(rawRole) ? rawRole : "Punong Barangay";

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

    const brief = await generateBriefWithGemini(dashboard, offline, lang, role);
    const pdfBytes = await generateExecutiveBriefPdf(brief, dashboard.alerts);

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'attachment; filename="barangayforesight-executive-brief.pdf"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: err instanceof Error ? err.message : "Failed to generate PDF",
      },
      { status: 500 }
    );
  }
}
