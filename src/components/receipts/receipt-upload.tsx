"use client";

import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { Upload, Loader2 } from "lucide-react";
import type { ParsedLineItem } from "@/lib/ocr/parser";
import { OcrReviewForm } from "./ocr-review-form";

type ReceiptUploadProps = {
  transactionId: string;
  transactionTotal: number;
  currentUserId: string;
  categories: { id: string; name: string }[];
  users: { id: string; display_name: string | null; email: string }[];
  onSuccess: () => void;
};

const TAX_PATTERN = /\b(tax|sales tax|state tax|local tax)\b/i;
const DISCOUNT_PATTERN = /\b(discount|savings|coupon|promo)\b/i;
const CHARGE_PATTERN = /\b(tax|discount|savings|coupon|promo|shipping|delivery|tip|surcharge|fee)\b/i;

function autoCategory(description: string): string {
  if (TAX_PATTERN.test(description)) return "Tax";
  if (DISCOUNT_PATTERN.test(description)) return "Discounts";
  return "Other";
}

function isChargeItem(description: string): boolean {
  return CHARGE_PATTERN.test(description);
}

export function ReceiptUpload({
  transactionId,
  currentUserId,
  categories,
  users,
  onSuccess,
}: ReceiptUploadProps) {
  const supabase = createClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [processing, setProcessing] = useState(false);
  const [parsedItems, setParsedItems] = useState<
    (ParsedLineItem & { category: string; purchasedById: string })[]
  >([]);
  const [showReview, setShowReview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawOcrText, setRawOcrText] = useState<string | null>(null);
  const [ocrEngine, setOcrEngine] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setProcessing(true);

    try {
      // Convert HEIC to JPEG if needed
      let processedFile = file;
      if (
        file.type === "image/heic" ||
        file.name.toLowerCase().endsWith(".heic")
      ) {
        const heic2any = (await import("heic2any")).default;
        const blob = await heic2any({ blob: file, toType: "image/jpeg" });
        processedFile = new File(
          [blob as Blob],
          file.name.replace(/\.heic$/i, ".jpg"),
          { type: "image/jpeg" }
        );
      }

      // Upload to Supabase Storage
      const filePath = `${transactionId}/${Date.now()}-${processedFile.name}`;
      const { error: uploadError } = await supabase.storage
        .from("receipts")
        .upload(filePath, processedFile);

      if (uploadError) throw new Error(uploadError.message);

      // Call OCR API
      const formData = new FormData();
      formData.append("file", processedFile);

      const ocrRes = await fetch("/api/ocr", {
        method: "POST",
        body: formData,
      });

      const ocrData = await ocrRes.json();

      if (!ocrRes.ok) {
        throw new Error(ocrData.error || "OCR failed");
      }

      // Save receipt record
      await supabase.from("receipts").insert({
        transaction_id: transactionId,
        file_path: filePath,
        file_name: processedFile.name,
        ocr_data: { rawText: ocrData.rawText, engine: ocrData.engine },
      });

      // Store raw OCR text and engine info for debugging/display
      setRawOcrText(ocrData.rawText || null);
      setOcrEngine(ocrData.engine || null);

      // Auto-categorize items: Tax → "Tax", Discount → "Discounts", else "Other"
      // Charges (tax/discount/shipping/fees) default to "Both" ownership
      const items = (ocrData.lineItems as ParsedLineItem[]).map((item) => ({
        ...item,
        category: autoCategory(item.description),
        purchasedById: isChargeItem(item.description)
          ? "__both__"
          : currentUserId,
      }));

      setParsedItems(items);
      setShowReview(true);
    } catch (err) {
      console.error("Receipt upload error:", err);
      setError(err instanceof Error ? err.message : "Upload failed");
    }
    setProcessing(false);
  }

  function handleDiscard() {
    setShowReview(false);
    setParsedItems([]);
    setRawOcrText(null);
    setOcrEngine(null);
  }

  function handleReviewSuccess() {
    setParsedItems([]);
    setShowReview(false);
    onSuccess();
  }

  if (showReview) {
    return (
      <OcrReviewForm
        items={parsedItems}
        transactionId={transactionId}
        currentUserId={currentUserId}
        categories={categories}
        users={users}
        ocrEngine={ocrEngine}
        rawOcrText={rawOcrText}
        onSuccess={handleReviewSuccess}
        onDiscard={handleDiscard}
      />
    );
  }

  return (
    <div>
      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md mb-4">
          {error}
        </div>
      )}
      <label
        htmlFor="receipt-upload"
        className="flex flex-col items-center justify-center gap-2 border-2 border-dashed rounded-lg p-6 cursor-pointer hover:bg-muted/50 transition-colors"
      >
        {processing ? (
          <>
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Processing receipt...
            </span>
          </>
        ) : (
          <>
            <Upload className="h-6 w-6 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Upload receipt (JPEG, PNG, PDF, HEIC)
            </span>
          </>
        )}
        <Input
          ref={fileRef}
          id="receipt-upload"
          type="file"
          accept="image/jpeg,image/png,image/heic,application/pdf"
          onChange={handleFileSelect}
          className="hidden"
          disabled={processing}
        />
      </label>
    </div>
  );
}
