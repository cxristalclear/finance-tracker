"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { X } from "lucide-react";
import type { ParsedLineItem } from "@/lib/ocr/parser";

const DISCOUNT_PATTERN = /\b(discount|savings|coupon|promo)\b/i;
const CHARGE_PATTERN = /\b(tax|discount|savings|coupon|promo|shipping|delivery|tip|surcharge|fee)\b/i;

function isChargeItem(description: string): boolean {
  return CHARGE_PATTERN.test(description);
}

function isDiscountItem(description: string): boolean {
  return DISCOUNT_PATTERN.test(description);
}

type ReviewItem = ParsedLineItem & { category: string; purchasedById: string };

type OcrReviewFormProps = {
  items: ReviewItem[];
  transactionId: string;
  currentUserId: string;
  categories: { id: string; name: string }[];
  users: { id: string; display_name: string | null; email: string }[];
  ocrEngine: string | null;
  rawOcrText: string | null;
  onSuccess: () => void;
  onDiscard: () => void;
};

export function OcrReviewForm({
  items: initialItems,
  transactionId,
  currentUserId,
  categories,
  users,
  ocrEngine,
  rawOcrText,
  onSuccess,
  onDiscard,
}: OcrReviewFormProps) {
  const supabase = createClient();
  const [parsedItems, setParsedItems] = useState<ReviewItem[]>(initialItems);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Recalculate discount line items' purchasedById based on product items.
   * All products = one person → discounts go to that person.
   * Mixed owners → discounts go to "Both" (__both__).
   */
  function recalcDiscountOwners(items: ReviewItem[]) {
    const productOwners = new Set(
      items
        .filter((it) => !isChargeItem(it.description))
        .map((it) => it.purchasedById)
    );

    const discountOwner =
      productOwners.size === 1
        ? Array.from(productOwners)[0]
        : "__both__";

    return items.map((it) =>
      isDiscountItem(it.description)
        ? { ...it, purchasedById: discountOwner }
        : it
    );
  }

  function updateItem(index: number, field: string, value: string | number) {
    setParsedItems((prev) => {
      const updated = prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      );

      // If a product item's purchasedById changed, recalculate discount owners
      if (field === "purchasedById" && !isChargeItem(prev[index].description)) {
        return recalcDiscountOwners(updated);
      }
      return updated;
    });
  }

  function removeItem(index: number) {
    setParsedItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSaveItems() {
    if (parsedItems.length === 0) return;

    setSaving(true);
    const { error: insertError } = await supabase.from("line_items").insert(
      parsedItems.map((item) => ({
        transaction_id: transactionId,
        description: item.description,
        amount: item.amount,
        category: item.category,
        purchased_by_id:
          item.purchasedById === "__both__" ? null : item.purchasedById,
      }))
    );

    if (insertError) {
      setError(insertError.message);
    } else {
      onSuccess();
    }
    setSaving(false);
  }

  // No items parsed state
  if (parsedItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>OCR Results</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-amber-600 bg-amber-50 dark:bg-amber-950/30 p-3 rounded-md">
            No line items could be automatically parsed from this receipt.
            {ocrEngine && (
              <span className="block mt-1 text-xs text-muted-foreground">
                OCR engine used: {ocrEngine}
              </span>
            )}
          </div>
          {rawOcrText && (
            <div>
              <Label className="text-xs font-medium">Raw OCR Text</Label>
              <pre className="mt-1 text-xs bg-muted p-3 rounded-md whitespace-pre-wrap max-h-48 overflow-y-auto">
                {rawOcrText}
              </pre>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            You can add line items manually using the form above.
          </p>
          <Button variant="outline" onClick={onDiscard}>
            Try Another Image
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review OCR Results</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
            {error}
          </div>
        )}
        {ocrEngine && (
          <p className="text-xs text-muted-foreground">
            OCR engine: {ocrEngine}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          {parsedItems.length} items detected. Edit as needed, then save.
        </p>
        <div className="space-y-3">
          {parsedItems.map((item, i) => (
            <div
              key={i}
              className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] items-end border-b pb-3"
            >
              <div>
                <Label className="text-xs">Description</Label>
                <Input
                  value={item.description}
                  onChange={(e) =>
                    updateItem(i, "description", e.target.value)
                  }
                />
              </div>
              <div>
                <Label className="text-xs">Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={item.amount}
                  onChange={(e) =>
                    updateItem(i, "amount", parseFloat(e.target.value) || 0)
                  }
                />
              </div>
              <div>
                <Label className="text-xs">Category</Label>
                <Select
                  value={item.category}
                  onValueChange={(v) => updateItem(i, "category", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.name}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Purchased by</Label>
                <Select
                  value={item.purchasedById}
                  onValueChange={(v) => updateItem(i, "purchasedById", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__both__">Both</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.id === currentUserId
                          ? "Me"
                          : u.display_name || u.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-1 items-end">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-destructive"
                  onClick={() => removeItem(i)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-3 pt-2">
          <Button variant="outline" onClick={onDiscard}>
            Discard
          </Button>
          <Button onClick={handleSaveItems} disabled={saving}>
            {saving ? "Saving..." : `Save ${parsedItems.length} Items`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
