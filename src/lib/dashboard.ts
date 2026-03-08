import { SupabaseClient } from "@supabase/supabase-js";

export type DateRange = {
  from: string; // ISO date string (YYYY-MM-DD)
  to: string;
};

export type SummaryStats = {
  totalSpent: number;
  transactionCount: number;
  unreconciledCount: number;
  byPerson: { userId: string | null; label: string; total: number }[];
};

export type CategoryBreakdown = {
  category: string;
  total: number;
};

export type PersonBreakdown = {
  userId: string | null;
  label: string;
  total: number;
};

/**
 * Get summary stats for a date range.
 * Uses transactions for totals and line_items for person breakdowns.
 */
export async function getSummaryStats(
  supabase: SupabaseClient,
  range: DateRange,
  users: { id: string; display_name: string | null; email: string }[]
): Promise<SummaryStats> {
  // Fetch transactions in date range
  const { data: transactions } = await supabase
    .from("transactions")
    .select("id, total_amount, is_reconciled, merchant")
    .gte("date", range.from)
    .lte("date", range.to);

  const txns = transactions ?? [];
  const totalSpent = txns.reduce((sum, t) => sum + Number(t.total_amount), 0);
  const unreconciledCount = txns.filter(
    (t) => !t.is_reconciled && !String(t.merchant ?? "").toUpperCase().includes("PAYROLL")
  ).length;

  // Fetch line items for those transactions, excluding hidden dashboard categories
  const txnIds = txns.map((t) => t.id);
  let byPerson: SummaryStats["byPerson"] = [];

  if (txnIds.length > 0) {
    const { data: hiddenCats } = await supabase
      .from("categories")
      .select("name")
      .eq("show_on_dashboard", false);
    const hiddenNames = new Set((hiddenCats ?? []).map((c) => c.name));

    const { data: items } = await supabase
      .from("line_items")
      .select("amount, purchased_by_id, category")
      .in("transaction_id", txnIds);

    const lineItems = (items ?? []).filter(
      (item) => !hiddenNames.has(item.category || "")
    );
    const personMap = new Map<string | null, number>();

    for (const item of lineItems) {
      const key = item.purchased_by_id;
      personMap.set(key, (personMap.get(key) ?? 0) + Number(item.amount));
    }

    byPerson = Array.from(personMap.entries()).map(([userId, total]) => ({
      userId,
      label: getPersonLabel(userId, users),
      total,
    }));
  }

  return {
    totalSpent,
    transactionCount: txns.length,
    unreconciledCount,
    byPerson,
  };
}

/**
 * Get spending breakdown by category for a date range.
 * Only includes categories where show_on_dashboard is true.
 */
export async function getCategoryBreakdown(
  supabase: SupabaseClient,
  range: DateRange
): Promise<CategoryBreakdown[]> {
  const { data: transactions } = await supabase
    .from("transactions")
    .select("id")
    .gte("date", range.from)
    .lte("date", range.to);

  const txnIds = (transactions ?? []).map((t) => t.id);
  if (txnIds.length === 0) return [];

  // Fetch hidden categories to exclude
  const { data: hiddenCats } = await supabase
    .from("categories")
    .select("name")
    .eq("show_on_dashboard", false);
  const hiddenNames = new Set((hiddenCats ?? []).map((c) => c.name));

  const { data: items } = await supabase
    .from("line_items")
    .select("amount, category")
    .in("transaction_id", txnIds);

  const lineItems = items ?? [];
  const categoryMap = new Map<string, number>();

  for (const item of lineItems) {
    const cat = item.category || "Uncategorized";
    if (hiddenNames.has(cat)) continue;
    categoryMap.set(cat, (categoryMap.get(cat) ?? 0) + Number(item.amount));
  }

  return Array.from(categoryMap.entries())
    .map(([category, total]) => ({ category, total: Math.round(total * 100) / 100 }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Get spending breakdown by person for a date range.
 */
export async function getPersonBreakdown(
  supabase: SupabaseClient,
  range: DateRange,
  users: { id: string; display_name: string | null; email: string }[]
): Promise<PersonBreakdown[]> {
  const { data: transactions } = await supabase
    .from("transactions")
    .select("id")
    .gte("date", range.from)
    .lte("date", range.to);

  const txnIds = (transactions ?? []).map((t) => t.id);
  if (txnIds.length === 0) return [];

  // Exclude hidden dashboard categories
  const { data: hiddenCats } = await supabase
    .from("categories")
    .select("name")
    .eq("show_on_dashboard", false);
  const hiddenNames = new Set((hiddenCats ?? []).map((c) => c.name));

  const { data: items } = await supabase
    .from("line_items")
    .select("amount, purchased_by_id, category")
    .in("transaction_id", txnIds);

  const lineItems = (items ?? []).filter(
    (item) => !hiddenNames.has(item.category || "")
  );
  const personMap = new Map<string | null, number>();

  for (const item of lineItems) {
    const key = item.purchased_by_id;
    personMap.set(key, (personMap.get(key) ?? 0) + Number(item.amount));
  }

  return Array.from(personMap.entries())
    .map(([userId, total]) => ({
      userId,
      label: getPersonLabel(userId, users),
      total: Math.round(total * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total);
}

function getPersonLabel(
  userId: string | null,
  users: { id: string; display_name: string | null; email: string }[]
): string {
  if (userId === null) return "Both";
  const user = users.find((u) => u.id === userId);
  return user?.display_name || user?.email || "Unknown";
}

/** Predefined date range presets */
export function getDateRange(
  preset: "this-month" | "last-3-months" | "this-year" | "all"
): DateRange {
  const now = new Date();
  const to = now.toISOString().split("T")[0];

  switch (preset) {
    case "this-month": {
      const from = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .split("T")[0];
      return { from, to };
    }
    case "last-3-months": {
      const from = new Date(now.getFullYear(), now.getMonth() - 2, 1)
        .toISOString()
        .split("T")[0];
      return { from, to };
    }
    case "this-year": {
      const from = `${now.getFullYear()}-01-01`;
      return { from, to };
    }
    case "all":
      return { from: "2000-01-01", to };
  }
}
