import { NextResponse } from "next/server";
import { z } from "zod";
import { draftOfficialDocument } from "@/lib/gemini";
import type { ApiResponse, OfficialDraftResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DraftSchema = z.object({
  templateType: z.enum([
    "SUPPLEMENTAL_ORDINANCE",
    "ANNEX7_CORRECTION",
    "BDRRMF_TRANSMITTAL",
    "DEV_FUND_CORRECTION",
    "COA_PREAUDIT_MEMO",
  ]),
  alertId: z.string().trim().max(120).optional(),
  customNotes: z.string().max(2_000).optional(),
  role: z
    .enum([
      "Punong Barangay",
      "Barangay Treasurer",
      "Barangay Secretary",
      "BAC Chair",
    ])
    .optional(),
  language: z.enum(["en", "ceb", "tl"]).optional(),
  offlineMode: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = DraftSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const result = await draftOfficialDocument(parsed.data);
    const body: ApiResponse<OfficialDraftResponse> = {
      success: true,
      data: result,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Failed to draft document",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
