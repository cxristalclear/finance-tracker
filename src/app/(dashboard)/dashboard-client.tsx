"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DollarSign,
  Receipt,
  AlertTriangle,
  Users,
} from "lucide-react";
import type {
  SummaryStats,
  CategoryBreakdown,
  PersonBreakdown,
} from "@/lib/dashboard";
import { SpendingByCategory } from "@/components/charts/spending-by-category";
import { SpendingByPerson } from "@/components/charts/spending-by-person";

type DashboardClientProps = {
  stats: SummaryStats;
  categoryData: CategoryBreakdown[];
  personData: PersonBreakdown[];
  dateRange: string;
  rangeLabel: string;
};

const RANGE_OPTIONS = [
  { value: "this-month", label: "This Month" },
  { value: "last-3-months", label: "Last 3 Months" },
  { value: "this-year", label: "This Year" },
  { value: "all", label: "All Time" },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export function DashboardClient({
  stats,
  categoryData,
  personData,
  dateRange,
}: DashboardClientProps) {
  const router = useRouter();
  const [range, setRange] = useState(dateRange);

  function handleRangeChange(value: string) {
    setRange(value);
    router.push(`/?range=${value}`);
  }

  // Find current user's spending and partner's spending
  const personTotals = stats.byPerson;

  return (
    <div className="space-y-6">
      {/* Header with date range selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of your joint spending
          </p>
        </div>
        <Select value={range} onValueChange={handleRangeChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Spent
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(stats.totalSpent)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.transactionCount} transaction
              {stats.transactionCount !== 1 ? "s" : ""}
            </p>
          </CardContent>
        </Card>

        {personTotals.map((p) => (
          <Card key={p.userId ?? "both"}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {p.label}
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(p.total)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.totalSpent > 0
                  ? `${Math.round((p.total / stats.totalSpent) * 100)}% of total`
                  : "0%"}
              </p>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Unreconciled
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.unreconciledCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              transaction{stats.unreconciledCount !== 1 ? "s" : ""} need line
              items
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5" />
              Spending by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <SpendingByCategory data={categoryData} />
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No categorized line items yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Spending by Person
            </CardTitle>
          </CardHeader>
          <CardContent>
            {personData.length > 0 ? (
              <SpendingByPerson data={personData} />
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No line items with person assignments yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
