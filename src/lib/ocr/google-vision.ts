type VisionResponse = {
  responses: Array<{
    textAnnotations?: Array<{
      description: string;
      boundingPoly?: unknown;
    }>;
    fullTextAnnotation?: {
      text: string;
    };
    error?: {
      message: string;
      code: number;
    };
  }>;
};

/**
 * Call Google Cloud Vision API to extract text from an image.
 * Returns the full text content, or throws on error.
 */
export async function ocrWithGoogleVision(
  imageBase64: string
): Promise<string> {
  const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_CLOUD_API_KEY not set");
  }

  const body = {
    requests: [
      {
        image: { content: imageBase64 },
        features: [{ type: "TEXT_DETECTION", maxResults: 1 }],
      },
    ],
  };

  const res = await fetch(
    `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Vision API error (${res.status}): ${text}`);
  }

  const data: VisionResponse = await res.json();
  const result = data.responses?.[0];

  if (result?.error) {
    throw new Error(
      `Vision API error: ${result.error.message} (code ${result.error.code})`
    );
  }

  const fullText = result?.fullTextAnnotation?.text ?? "";
  if (!fullText) {
    throw new Error("No text detected in image");
  }

  return fullText;
}
