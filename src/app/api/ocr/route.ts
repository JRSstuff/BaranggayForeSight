import { NextResponse } from "next/server";
import { z } from "zod";
import { extractDocumentWithGemini } from "@/lib/gemini";
import type { ApiResponse, OcrExtractionResult } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OcrSchema = z.object({
  rawText: z.string().max(40_000).optional(),
  sampleId: z.string().trim().max(80).optional(),
  fileName: z.string().trim().max(200).optional(),
  mimeType: z.string().trim().max(80).optional(),
  base64Data: z.string().max(8_000_000).optional(),
  attestedNoPii: z.boolean().optional(),
  offlineMode: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = OcrSchema.safeParse(raw);
    if (!parsed.success) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: parsed.error.issues.map((i) => i.message).join("; "),
      };
      return NextResponse.json(body, { status: 400 });
    }

    if (
      !parsed.data.rawText?.trim() &&
      !parsed.data.sampleId &&
      !parsed.data.base64Data
    ) {
      const body: ApiResponse<null> = {
        success: false,
        data: null,
        error: "Provide rawText, sampleId, or an uploaded file payload.",
      };
      return NextResponse.json(body, { status: 400 });
    }

    const result = await extractDocumentWithGemini(parsed.data);
    const body: ApiResponse<OcrExtractionResult> = {
      success: true,
      data: result,
      error: null,
    };
    return NextResponse.json(body);
  } catch (err) {
    const body: ApiResponse<null> = {
      success: false,
      data: null,
      error: err instanceof Error ? err.message : "OCR extraction failed",
    };
    return NextResponse.json(body, { status: 500 });
  }
}
