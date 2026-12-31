import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createVoucher,
  getBudgetLineById,
  getBudgetLines,
  getLedgerDocuments,
  getVouchers,
} from "@/lib/db";
import {
  computeStatutoryGauges,
  evaluateVoucher,
  extractBdrrmfSummary,
} from "@/lib/rules-engine";
import type {
  ApiResponse,
  BudgetLine,
  StatutoryGauge,
  Voucher,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateVoucherSchema = z.object({
  refNo: z.string().trim().min(2).max(40).optional(),
  title: z.string().trim().min(3).max(160),
  payeeLabel: z.string().trim().min(2).max(140),
  budgetLineId: z.string().trim().min(2).max(40),
  amount: z.number().finite().positive().max(100_000_000),
  submittedByRole: z.string().trim().min(2).max(80).optional(),
  citedBudgetVersion: z.number().int().positive().optional(),
  citedBudgetHash: z.string().trim().min(8).max(128).optional(),
  status: z.enum(["PENDING", "FOR_REVIEW", "PASSED", "CLEARED"]).optional(),
});

export async function GET() {
  try {
    const budgetLines = getBudgetLines();
    const byId = new Map(budgetLines.map((l) => [l.id, l]));
    const vouchers = getVouchers().map((v) =>
      evaluateVoucher(v, byId.get(v.budgetLineId))
    );
    const statutoryGauges = computeStatutoryGauges(
      budgetLines,
      extractBdrrmfSummary(getLedgerDocuments())
    );
    const body: ApiResponse<{
      vouchers: Voucher[];
      budgetLines: BudgetLine[];
      statutoryGauges: StatutoryGauge[];
    }> = {
      success: true,
      data: { vouchers, budgetLines, statutoryGauges },
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to load vouchers",
    };
    return NextResponse.json(body, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = CreateVoucherSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const line = getBudgetLineById(parsed.data.budgetLineId);
    if (!line) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: `Budget line not found: ${parsed.data.budgetLineId}`,
      };
      return NextResponse.json(body, { status: 404 });
    }

    const created = createVoucher(parsed.data);
    const evaluated = evaluateVoucher(created, line);
    const body: ApiResponse<Voucher> = {
      success: true,
      data: evaluated,
      error: null,
    };
    return NextResponse.json(body, { status: 201 });
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to create voucher",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
