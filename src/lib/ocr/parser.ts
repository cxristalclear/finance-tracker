export type ParsedLineItem = {
  description: string;
  amount: number;
};

/**
 * Parse raw OCR text from a receipt into line items.
* Uses multiple strategies to handle different OCR text formats:
 *  1. Same-line: "ITEM NAME  $12.99"
 *  2. Multi-line: description on one line, price on the next
 *  3. Dollar-sign anywhere in a line with surrounding text
 * This is a best-effort heuristic -- user will confirm/edit results.
 */
export function parseReceiptText(rawText: string): ParsedLineItem[] {
  const lines = rawText.split("\n").map((l) => l.trim()).filter(Boolean);
  const items: ParsedLineItem[] = [];
  const seen = new Set<string>();

  // Lines to skip (aggregates, payment info, metadata -- NOT charges)
  // Tax, discounts, shipping are kept as line items for reconciliation
  const skipPatterns = [
    /\b(sub\s*total|subtotal)\b/i,
    /^total\b/i,
    /\b(visa|mastercard|debit|credit|change due|cash|tender)\b/i,
    /\b(thank|welcome|store\s*(#|location)|date|time|phone|tel|fax|www|http)\b/i,
    /\b(order\s*(number|#|no)|confirmation)\b/i,
    /\b(sold\s*by|fulfilled\s*by|marketplace)\b/i,
    /\b(payment\s*summary|default\s*\*)\b/i,
    /\b(purchased|at\s+\w+\s+points)\b/i,
    /^\*+$/,
    /^-+$/,
    /^\d{2}[\/\-]\d{2}[\/\-]\d{2,4}/,
    /^qty\s+\d+$/i,       // standalone "Qty 1" lines
  ];

  // Lines that represent charges/adjustments (tax, discounts, shipping)
  // These are included as line items so the total reconciles
  const chargePatterns = [
    /\btax\b/i,
    /\b(sales tax|state tax|local tax)\b/i,
    /\b(discount|savings|coupon|promo)\b/i,
    /\b(shipping|delivery|handling)\b/i,
    /\b(tip|gratuity|service fee|surcharge)\b/i,
  ];

  function shouldSkip(text: string): boolean {
    return skipPatterns.some((p) => p.test(text));
  }

  /** Returns a number if line is just a price (e.g., "$12.99", "-$6.50", "Free") */
  function isPriceLine(text: string): number | null {
    if (/^free$/i.test(text)) return 0;
    const m = text.match(/^-?\$?\s*(\d+\.\d{2})\s*$/);
    if (!m) return null;
    const val = parseFloat(m[1]);
    return text.startsWith("-") ? -val : val;
  }

  /** True if the line is a charge/adjustment (tax, discount, etc.) */
  function isChargeLine(text: string): boolean {
    return chargePatterns.some((p) => p.test(text));
  }

  /** True if a line looks like a product description (has letters, not a skip line) */
  function isDescriptionLine(text: string): boolean {
    if (shouldSkip(text)) return false;
    if (isPriceLine(text) !== null) return false;
    return /[a-zA-Z]{2,}/.test(text) && text.length >= 3;
  }

  function addItem(description: string, amount: number) {
    description = description
      .replace(/^[\s*#•·>]+|[\s*#•·]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (description.length < 2) return;
    // Allow negative amounts (discounts) but not zero or absurdly large
    if (amount === 0 || Math.abs(amount) > 10000) return;

    const key = `${description.toLowerCase()}|${amount.toFixed(2)}`;
    if (seen.has(key)) return;
    seen.add(key);

    items.push({ description, amount });
  }

  // --- Strategy 1: Same-line price ---
  // "MILK 2% GALLON  3.49" or "Bread $2.99" or "Discounts -$6.50"
  const sameLine = /^(.+?)\s+(-?\$?\s*\d+\.\d{2})\s*[A-Z]?\s*$/;

  // --- Strategy 2: Multi-line (description then price on next line) ---
  // We'll do this in the loop by looking ahead

  const usedLines = new Set<number>();

  // Pass A: Multi-line detection (description line followed by price line)
  // Handles web receipts like Target.com: "STAR WAR PUZ...\n$12.99\nQty 1"
  for (let i = 0; i < lines.length - 1; i++) {
    if (usedLines.has(i)) continue;
    const line = lines[i];
    if (shouldSkip(line)) continue;

    if (isDescriptionLine(line) || isChargeLine(line)) {
      const nextPrice = isPriceLine(lines[i + 1]);
      if (nextPrice !== null) {
        addItem(line, nextPrice);
        usedLines.add(i);
        usedLines.add(i + 1);

        // Consume sub-detail lines that repeat the same price
        // e.g., "Buy 1, get 1 50% off select\n-$6.50" after "Discounts\n-$6.50"
        let j = i + 2;
        while (j < lines.length - 1) {
          const subPrice = isPriceLine(lines[j + 1]);
          if (subPrice === nextPrice && !usedLines.has(j)) {
            usedLines.add(j);
            usedLines.add(j + 1);
            j += 2;
          } else {
            break;
          }
        }
        continue;
      }
    }
  }

  // Pass B: Same-line and dollar-sign detection
  for (let i = 0; i < lines.length; i++) {
    if (usedLines.has(i)) continue;
    const line = lines[i];
    if (shouldSkip(line)) continue;

    const endMatch = line.match(sameLine);
    if (endMatch) {
      const desc = endMatch[1];
      const rawPrice = endMatch[2].replace(/[\s$]/g, "");
      const amount = parseFloat(rawPrice);
      if (!shouldSkip(desc) && !isNaN(amount)) {
        addItem(desc, amount);
        usedLines.add(i);
        continue;
      }
    }

    const dollarMatch = line.match(/-?\$(\d+\.\d{2})/);
    if (dollarMatch) {
      const allPrices = line.match(/-?\$\d+\.\d{2}/g);
      if (allPrices && allPrices.length === 1) {
        const val = parseFloat(dollarMatch[1]);
        const amount = dollarMatch[0].startsWith("-") ? -val : val;
        const desc = line.replace(dollarMatch[0], "").trim();
        if (desc.length >= 2 && !shouldSkip(desc)) {
          addItem(desc, amount);
          usedLines.add(i);
        }
      }
    }
  }

  // Pass C: Column-layout matching for OCR that reads labels then values
  // Google Vision sometimes reads two-column tables as:
  //   "Shipping\nTax\nTotal\nFree\n$2.18\n$28.66"
  // We pair labels and values by position.
  const labels: { index: number; text: string; isCharge: boolean }[] = [];
  const values: { index: number; amount: number }[] = [];
  let collectingLabels = false;

  for (let i = 0; i < lines.length; i++) {
    if (usedLines.has(i)) {
      // Reset and keep searching for label-value blocks further down
      labels.length = 0;
      values.length = 0;
      collectingLabels = false;
      continue;
    }

    const line = lines[i];
    const price = isPriceLine(line);
    const isCharge = isChargeLine(line);
    const isSkip = shouldSkip(line);

    // A label is a charge or skip keyword with no price on the same line
    if ((isCharge || isSkip) && price === null && values.length === 0) {
      labels.push({ index: i, text: line, isCharge });
      collectingLabels = true;
      continue;
    }

    // After labels, collect their values (prices or "Free")
    if (collectingLabels && labels.length >= 2 && price !== null) {
      values.push({ index: i, amount: price });
      if (values.length >= labels.length) break;
      continue;
    }

    // Something unexpected -- reset if we haven't collected enough
    if (collectingLabels) {
      if (labels.length >= 2 && values.length > 0) break;
      labels.length = 0;
      values.length = 0;
      collectingLabels = false;
    }
  }

  // Pair labels with values by position
  if (labels.length >= 2 && values.length === labels.length) {
    for (let j = 0; j < labels.length; j++) {
      const label = labels[j];
      const value = values[j];
      if (label.isCharge && !usedLines.has(label.index)) {
        addItem(label.text, value.amount);
      }
      usedLines.add(label.index);
      usedLines.add(value.index);
    }
  }

  return items;
}
