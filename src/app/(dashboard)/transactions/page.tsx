import { createClient } from "@/lib/supabase/server";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus } from "lucide-react";
import { TransactionFilters } from "@/app/(dashboard)/transactions/transaction-filters";

const PAGE_SIZE = 50;

type SearchParams = {
  page?: string;
  dateFrom?: string;
  dateTo?: string;
  reconciled?: string;
};

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10));
  const dateFrom = params.dateFrom ?? undefined;
  const dateTo = params.dateTo ?? undefined;
  const reconciledFilter =
    params.reconciled === "true"
      ? true
      : params.reconciled === "false"
        ? false
        : undefined;

  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select("*", { count: "exact" })
    .order("date", { ascending: false });

  if (dateFrom) query = query.gte("date", dateFrom);
  if (dateTo) query = query.lte("date", dateTo);
  if (reconciledFilter !== undefined) {
    query = query.eq("is_reconciled", reconciledFilter);
  }

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  const { data: transactions, error, count } = await query.range(from, to);

  if (error) {
    return (
      <div>
        <p className="text-destructive">Error loading transactions: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Transactions</h1>
          <p className="text-muted-foreground">
            View and manage your transactions
          </p>
        </div>
        <Link href="/transactions/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>
        </Link>
      </div>

      <TransactionFilters
        dateFrom={dateFrom}
        dateTo={dateTo}
        reconciled={params.reconciled}
      />

      <TransactionTable
        transactions={transactions ?? []}
        totalCount={count ?? 0}
        page={page}
      />
    </div>
  );
}
