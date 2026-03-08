"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, ArrowRight, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SearchResult = {
  id: string;
  description: string;
  amount: number;
  category: string;
  purchased_by_id: string | null;
  transaction_id: string;
  merchant: string;
  date: string;
};

type Props = {
  users: { id: string; display_name: string | null; email: string }[];
  currentUserId: string;
};

export function SearchClient({ users, currentUserId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [recentLoading, setRecentLoading] = useState(true);

  const supabase = createClient();

  const fetchRecent = useCallback(async () => {
    setRecentLoading(true);
    const { data: txnData } = await supabase
      .from("transactions")
      .select("id, date, merchant")
      .order("date", { ascending: false })
      .limit(50);

    if (!txnData || txnData.length === 0) {
      setRecentLoading(false);
      return;
    }

    const txnIds = txnData.map((t) => t.id);
    const { data } = await supabase
      .from("line_items")
      .select("id, description, amount, category, purchased_by_id, transaction_id, created_at")
      .in("transaction_id", txnIds)
      .order("created_at", { ascending: false })
      .limit(100);

    if (!data) {
      setRecentLoading(false);
      return;
    }

    const txnMap = new Map(
      txnData.map((t) => [t.id, { date: t.date, merchant: t.merchant }])
    );

    const combined: SearchResult[] = data
      .map((item) => {
        const txn = txnMap.get(item.transaction_id);
        return { ...item, merchant: txn?.merchant ?? "Unknown", date: txn?.date ?? "" };
      })
      .sort((a, b) => {
        const dateCmp = (b.date || "").localeCompare(a.date || "");
        if (dateCmp !== 0) return dateCmp;
        return (b.created_at || "").localeCompare(a.created_at || "");
      })
      .slice(0, 25)
      .map((item) => {
        const { created_at, ...rest } = item;
        void created_at;
        return rest;
      });

    setResults(combined);
    setRecentLoading(false);
  }, [supabase]);

  const doSearch = useCallback(
    async (searchQuery: string) => {
      if (searchQuery.trim().length < 2) {
        setResults([]);
        setSearched(false);
        return;
      }

      setLoading(true);
      setSearched(true);

      const { data } = await supabase
        .from("line_items")
        .select(
          "id, description, amount, category, purchased_by_id, transaction_id"
        )
        .ilike("description", `%${searchQuery.trim()}%`)
        .order("created_at", { ascending: false })
        .limit(50);

      if (!data || data.length === 0) {
        setResults([]);
        setLoading(false);
        return;
      }

      // Fetch parent transactions for dates and merchants
      const txnIds = Array.from(new Set(data.map((d) => d.transaction_id)));
      const { data: txns } = await supabase
        .from("transactions")
        .select("id, date, merchant")
        .in("id", txnIds);

      const txnMap = new Map(
        (txns ?? []).map((t) => [t.id, { date: t.date, merchant: t.merchant }])
      );

      const combined: SearchResult[] = data.map((item) => {
        const txn = txnMap.get(item.transaction_id);
        return {
          ...item,
          merchant: txn?.merchant ?? "Unknown",
          date: txn?.date ?? "",
        };
      });

      setResults(combined);
      setLoading(false);
    },
    [supabase]
  );

  useEffect(() => {
    if (initialQuery) {
      doSearch(initialQuery);
    } else {
      fetchRecent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/search?q=${encodeURIComponent(query)}`);
    doSearch(query);
  }

  function getPersonLabel(userId: string | null) {
    if (userId === null) return "Both";
    if (userId === currentUserId) return "Me";
    const user = users.find((u) => u.id === userId);
    return user?.display_name || user?.email || "Unknown";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Search Line Items</h1>
        <p className="text-muted-foreground">
          Search across all line item descriptions
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 max-w-lg">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search items (e.g. coffee, groceries...)"
            className="pl-10"
          />
        </div>
      </form>

      {(loading || (recentLoading && !searched)) && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          {loading ? "Searching..." : "Loading recent items..."}
        </div>
      )}

      {searched && !loading && results.length === 0 && (
        <p className="text-muted-foreground">
          No line items found matching &quot;{query}&quot;
        </p>
      )}

      {results.length > 0 && !(recentLoading && !searched) && (
        <>
          <h2 className="text-lg font-medium">
            {searched ? "Search Results" : "25 Most Recent Line Items"}
          </h2>
          <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="hidden sm:table-cell">
                  Category
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  Purchased By
                </TableHead>
                <TableHead className="hidden md:table-cell">Date</TableHead>
                <TableHead className="hidden sm:table-cell">
                  Merchant
                </TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(() => {
                let groupNum = -1;
                let prevTxnId: string | null = null;
                const groupByTxn = results.map((r) => {
                  if (r.transaction_id !== prevTxnId) {
                    prevTxnId = r.transaction_id;
                    groupNum++;
                  }
                  return groupNum;
                });

                return results.map((item, index) => (
                <TableRow
                  key={item.id}
                  className={groupByTxn[index] % 2 === 1 ? "bg-muted/40" : ""}
                >
                  <TableCell className="font-medium max-w-[200px] truncate">
                    {item.description}
                  </TableCell>
                  <TableCell
                    className={
                      item.amount < 0 ? "text-green-600" : ""
                    }
                  >
                    ${Math.abs(item.amount).toFixed(2)}
                    {item.amount < 0 && " (credit)"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant="secondary">{item.category}</Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {getPersonLabel(item.purchased_by_id)}
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {item.date}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {item.merchant}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/transactions/${item.transaction_id}`}
                      className="text-primary hover:underline"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </TableCell>
                </TableRow>
              ));
              })()}
            </TableBody>
          </Table>
        </div>
        </>
      )}

      {results.length > 0 && !(recentLoading && !searched) && (
        <p className="text-xs text-muted-foreground">
          {searched
            ? `Showing ${results.length} result${results.length !== 1 ? "s" : ""}${results.length === 50 ? " (max 50)" : ""}`
            : "25 most recent line items"}
        </p>
      )}
    </div>
  );
}
