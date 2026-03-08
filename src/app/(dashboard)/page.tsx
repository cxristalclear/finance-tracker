import { createClient } from "@/lib/supabase/server";
import {
  getSummaryStats,
  getCategoryBreakdown,
  getPersonBreakdown,
  getDateRange,
} from "@/lib/dashboard";
import { DashboardClient } from "./dashboard-client";

type Props = {
  searchParams: Promise<{ range?: string }>;
};

const RANGE_LABELS: Record<string, string> = {
  "this-month": "This Month",
  "last-3-months": "Last 3 Months",
  "this-year": "This Year",
  all: "All Time",
};

export default async function DashboardPage({ searchParams }: Props) {
  const params = await searchParams;
  const rangeKey = params.range ?? "this-month";
  const validRange = ["this-month", "last-3-months", "this-year", "all"].includes(rangeKey)
    ? (rangeKey as "this-month" | "last-3-months" | "this-year" | "all")
    : "this-month";

  const range = getDateRange(validRange);
  const supabase = await createClient();

  // Fetch all users for person labels
  const { data: usersData } = await supabase
    .from("users")
    .select("id, display_name, email");
  const users = usersData ?? [];

  // Fetch dashboard data in parallel
  const [stats, categoryData, personData] = await Promise.all([
    getSummaryStats(supabase, range, users),
    getCategoryBreakdown(supabase, range),
    getPersonBreakdown(supabase, range, users),
  ]);

  return (
    <DashboardClient
      stats={stats}
      categoryData={categoryData}
      personData={personData}
      dateRange={validRange}
      rangeLabel={RANGE_LABELS[validRange]}
    />
  );
}