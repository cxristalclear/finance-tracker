import Papa from "papaparse";

export type CsvRow = Record<string, string>;

export type CsvParseResult = {
  headers: string[];
  rows: CsvRow[];
};

export function parseCsv(file: File): Promise<CsvParseResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<CsvRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        const headers = results.meta.fields ?? [];
        resolve({ headers, rows: results.data });
      },
      error(err) {
        reject(err);
      },
    });
  });
}

/** Known RBFCU column mapping */
const RBFCU_HEADERS = ["Post Date", "Amount", "Check Number", "Payee", "Memo"];

export type ColumnMapping = {
  date: string;
  merchant: string;
  amount: string;
};

/**
 * Try to auto-detect column mapping from headers.
 * Returns a mapping if RBFCU format is detected, otherwise null.
 */
export function autoDetectMapping(headers: string[]): ColumnMapping | null {
  const normalized = headers.map((h) => h.trim().toLowerCase());

  // RBFCU: "Post Date", "Amount", "Payee"
  if (
    RBFCU_HEADERS.every((h) =>
      normalized.includes(h.toLowerCase())
    )
  ) {
    return { date: "Post Date", amount: "Amount", merchant: "Payee" };
  }

  // Generic heuristic: look for common column names
  const dateCol = headers.find((h) =>
    /^(post\s*date|date|trans(action)?\s*date)$/i.test(h.trim())
  );
  const amountCol = headers.find((h) =>
    /^(amount|debit|credit|total)$/i.test(h.trim())
  );
  const merchantCol = headers.find((h) =>
    /^(payee|merchant|description|name|memo)$/i.test(h.trim())
  );

  if (dateCol && amountCol && merchantCol) {
    return { date: dateCol, amount: amountCol, merchant: merchantCol };
  }

  return null;
}

/**
 * Parse a date string in MM/DD/YYYY format to YYYY-MM-DD.
 */
export function normalizeDate(raw: string): string {
  const trimmed = raw.trim();

  // MM/DD/YYYY
  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const [, m, d, y] = slashMatch;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // Fallback: try Date constructor
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return trimmed;
}

/**
 * Parse amount string: remove quotes, handle negatives.
 * RBFCU negatives are debits (spending). We store as positive amounts.
 */
export function normalizeAmount(raw: string): number {
  const cleaned = raw.replace(/[^0-9.\-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.abs(num);
}
