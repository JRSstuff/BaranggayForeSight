import { NextResponse } from "next/server";
import { z } from "zod";
import { runBarangayCopilot } from "@/lib/gemini";
import type { ApiResponse, CopilotResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CopilotSchema = z.object({
  message: z.string().trim().min(2).max(1_500),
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
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().trim().min(1).max(1_500),
      })
    )
    .max(6)
    .optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = CopilotSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const result = await runBarangayCopilot(parsed.data);
    const body: ApiResponse<CopilotResponse> = {
      success: true,
      data: result,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Copilot request failed",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
