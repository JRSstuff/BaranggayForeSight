import { NextResponse } from "next/server";
import { z } from "zod";
import { semanticSearchLedger } from "@/lib/gemini";
import type { ApiResponse, SemanticSearchResponse } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SearchSchema = z.object({
  query: z.string().trim().min(1).max(400),
  offlineMode: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = SearchSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    const result = await semanticSearchLedger(
      parsed.data.query,
      Boolean(parsed.data.offlineMode)
    );
    const body: ApiResponse<SemanticSearchResponse> = {
      success: true,
      data: result,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "Semantic search failed",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
