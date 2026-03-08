import OpenAI from "openai";
import type { ParsedLineItem } from "./parser";

const SYSTEM_PROMPT = `You are a receipt parser. Given an image of a receipt or order summary, extract ALL line items including:
- Products/items with their prices
- Tax (sales tax, state tax, etc.)
- Discounts (as negative amounts, e.g., -6.50)
- Shipping charges (if not free)
- Tips, surcharges, service fees

Do NOT include:
- Subtotal (it's just a sum of items)
- Total (it's the final amount)
- Payment method info

Return ONLY a valid JSON array of objects with "description" (string) and "amount" (number).
Use negative numbers for discounts/credits.
Example: [{"description":"Milk 2%","amount":3.49},{"description":"Tax","amount":0.29},{"description":"Coupon","amount":-1.00}]

If you cannot find any line items, return an empty array: []`;

/**
 * Use OpenAI GPT-4o vision to extract line items from a receipt image.
 * Sends the image directly -- no OCR text needed.
 */
export async function parseWithOpenAI(
  imageBase64: string,
  mimeType: string = "image/png"
): Promise<{ lineItems: ParsedLineItem[]; rawResponse: string }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not set");
  }

  const openai = new OpenAI({ apiKey });

  const dataUrl = `data:${mimeType};base64,${imageBase64}`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    max_tokens: 1024,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: dataUrl, detail: "high" },
          },
          {
            type: "text",
            text: "Extract all line items from this receipt image as JSON.",
          },
        ],
      },
    ],
  });

  const rawResponse = response.choices[0]?.message?.content ?? "[]";

  // Extract JSON from the response (handle markdown code blocks)
  let jsonStr = rawResponse.trim();
  const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  }

  let lineItems: ParsedLineItem[] = [];
  try {
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed)) {
      lineItems = parsed
        .filter(
          (item: Record<string, unknown>) =>
            typeof item.description === "string" &&
            typeof item.amount === "number" &&
            item.amount !== 0
        )
        .map((item: Record<string, unknown>) => ({
          description: String(item.description).trim(),
          amount: Number(item.amount),
        }));
    }
  } catch {
    console.error("[OpenAI Vision] Failed to parse JSON:", rawResponse);
  }

  return { lineItems, rawResponse };
}
