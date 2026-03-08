import Tesseract from "tesseract.js";

/**
 * Run Tesseract.js OCR on a base64-encoded image.
 * Server-side fallback when Google Vision is unavailable.
 */
export async function ocrWithTesseract(
  imageBase64: string
): Promise<string> {
  const buffer = Buffer.from(imageBase64, "base64");

  const result = await Tesseract.recognize(buffer, "eng", {
    logger: () => {},
  });

  const text = result.data.text?.trim();
  if (!text) {
    throw new Error("No text detected by Tesseract");
  }

  return text;
}
