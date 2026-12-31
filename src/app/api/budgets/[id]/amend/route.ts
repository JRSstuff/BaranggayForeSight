import { NextResponse } from "next/server";
import { z } from "zod";
import {
  amendBudgetLine,
  getBudgetLineById,
  getVouchers,
} from "@/lib/db";
import { evaluateVoucher } from "@/lib/rules-engine";
import type {
  ApiResponse,
  BudgetLine,
  LedgerDocument,
  Voucher,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AmendBudgetSchema = z.object({
  newAllocatedAmount: z.number().finite().min(0).max(100_000_000),
  ordinanceRef: z.string().trim().min(2).max(120),
  reason: z.string().trim().min(3).max(400),
  updatedByRole: z.string().trim().min(2).max(80).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = getBudgetLineById(id);
    if (!existing) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: `Budget line not found: ${id}`,
      };
      return NextResponse.json(body, { status: 404 });
    }

    const raw = await request.json();
    const parsed = AmendBudgetSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const { budgetLine, supplementalDocument } = amendBudgetLine(
      id,
      parsed.data.newAllocatedAmount,
      parsed.data.ordinanceRef,
      parsed.data.reason,
      parsed.data.updatedByRole ?? "Punong Barangay"
    );

    const affectedVouchers = getVouchers()
      .filter((v) => v.budgetLineId === id)
      .map((v) => evaluateVoucher(v, budgetLine));

    const body: ApiResponse<{
      budgetLine: BudgetLine;
      amendmentDoc: LedgerDocument;
      impactedVouchers: Voucher[];
    }> = {
      success: true,
      data: {
        budgetLine,
        amendmentDoc: supplementalDocument,
        impactedVouchers: affectedVouchers,
      },
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to amend budget line",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
