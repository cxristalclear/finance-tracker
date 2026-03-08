import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseWithOpenAI } from "@/lib/ocr/openai-vision";
import { ocrWithGoogleVision } from "@/lib/ocr/google-vision";
import { ocrWithTesseract } from "@/lib/ocr/tesseract";
import { parseReceiptText } from "@/lib/ocr/parser";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const mimeType = file.type || "image/png";

    // Strategy 1: OpenAI GPT-4o Vision (best accuracy)
    if (process.env.OPENAI_API_KEY) {
      try {
        console.log("[OCR] Trying OpenAI GPT-4o Vision...");
        const { lineItems, rawResponse } = await parseWithOpenAI(
          base64,
          mimeType
        );
        console.log(
          `[OCR] OpenAI returned ${lineItems.length} items:`,
          lineItems
        );

        // Also grab raw OCR text from Google Vision for the receipt record
        let rawText = "";
        try {
          rawText = await ocrWithGoogleVision(base64);
        } catch {
          rawText = rawResponse;
        }

        return NextResponse.json({
          rawText,
          lineItems,
          engine: "openai-gpt4o",
        });
      } catch (openaiError) {
        console.warn("[OCR] OpenAI failed, falling back:", openaiError);
      }
    }

    // Strategy 2: Google Vision OCR + regex parser (fallback)
    let rawText = "";
    let ocrEngine = "google-vision";

    try {
      rawText = await ocrWithGoogleVision(base64);
    } catch (googleError) {
      console.warn(
        "[OCR] Google Vision failed, falling back to Tesseract:",
        googleError
      );
      ocrEngine = "tesseract";
      try {
        rawText = await ocrWithTesseract(base64);
      } catch (tesseractError) {
        console.error("[OCR] Tesseract also failed:", tesseractError);
        return NextResponse.json(
          { error: "All OCR engines failed. Please add line items manually." },
          { status: 500 }
        );
      }
    }

    console.log(`[OCR] Engine: ${ocrEngine}`);
    console.log(`[OCR] Raw text (first 500):`, rawText.substring(0, 500));

    const lineItems = parseReceiptText(rawText);
    console.log(`[OCR] Parsed ${lineItems.length} line items:`, lineItems);

    return NextResponse.json({ rawText, lineItems, engine: ocrEngine });
  } catch (err) {
    console.error("OCR route error:", err);
    return NextResponse.json(
      { error: "Failed to process receipt" },
      { status: 500 }
    );
  }
}
