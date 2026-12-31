import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getBfdpItems,
  getBudgetLines,
  getLedgerDocuments,
  getTamperedDocIds,
  getVouchers,
} from "@/lib/db";
import { generateBriefWithGemini } from "@/lib/gemini";
import { buildDashboardResponse } from "@/lib/rules-engine";
import { BARANGAY_NAME, BASE_ORDINANCE_REF, FISCAL_YEAR } from "@/lib/seed";
import type { ApiResponse, ExecutiveBrief } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BriefRequestSchema = z.object({
  offlineMode: z.boolean().optional(),
  language: z.enum(["en", "ceb", "tl"]).optional(),
  role: z
    .enum([
      "Punong Barangay",
      "Barangay Treasurer",
      "Barangay Secretary",
      "BAC Chair",
    ])
    .optional(),
});

export async function POST(request: Request) {
  try {
    let payload: unknown = {};
    try {
      const text = await request.text();
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = {};
    }

    const parsed = BriefRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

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

    const brief = await generateBriefWithGemini(
      dashboard,
      Boolean(parsed.data.offlineMode),
      parsed.data.language ?? "en",
      parsed.data.role ?? "Punong Barangay"
    );

    const body: ApiResponse<ExecutiveBrief> = {
      success: true,
      data: brief,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error:
        err instanceof Error
          ? err.message
          : "Failed to generate executive brief",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
