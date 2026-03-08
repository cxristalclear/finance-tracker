"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Wallet } from "lucide-react";
import type { Transaction as TransactionType } from "@/types/database";

const PAGE_SIZE = 50;

type TransactionTableProps = {
  transactions: TransactionType[];
  totalCount: number;
  page: number;
};

export function TransactionTable({
  transactions,
  totalCount,
  page,
}: TransactionTableProps) {
  const searchParams = useSearchParams();
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  function buildPageUrl(newPage: number) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("page", newPage.toString());
    return `/transactions?${next.toString()}`;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Merchant</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No transactions found.
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((tx) => {
                const isPayroll =
                  tx.merchant.toUpperCase().includes("PAYROLL");
                const needsReconcile =
                  !isPayroll && !tx.is_reconciled;

                return (
                <TableRow
                  key={tx.id}
                  className={
                    needsReconcile ? "bg-amber-50/50 dark:bg-amber-950/10" : ""
                  }
                >
                  <TableCell
                    className={isPayroll ? "text-green-600 dark:text-green-500" : ""}
                  >
                    {tx.date}
                  </TableCell>
                  <TableCell
                    className={isPayroll ? "text-green-600 dark:text-green-500 font-medium" : ""}
                  >
                    {tx.merchant}
                  </TableCell>
                  <TableCell
                    className={`text-right ${isPayroll ? "text-green-600 dark:text-green-500" : ""}`}
                  >
                    {(() => {
                      const amt = Number(tx.total_amount);
                      const isIncome = amt < 0 || isPayroll;
                      return `${isIncome ? "+" : "-"}$${Math.abs(amt).toFixed(2)}`;
                    })()}
                  </TableCell>
                  <TableCell>
                    {isPayroll ? (
                      <Badge variant="secondary" className="gap-1 text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-950">
                        <Wallet className="h-3 w-3" />
                        Paycheck
                      </Badge>
                    ) : tx.is_reconciled ? (
                      <Badge variant="secondary">Reconciled</Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Unreconciled
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Link href={`/transactions/${tx.id}`}>
                      <Button variant="ghost" size="sm">
                        View
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages} ({totalCount} total)
          </p>
          <div className="flex gap-2">
            <Link href={page > 1 ? buildPageUrl(page - 1) : "#"}>
              <Button variant="outline" size="sm" disabled={page <= 1}>
                Previous
              </Button>
            </Link>
            <Link href={page < totalPages ? buildPageUrl(page + 1) : "#"}>
              <Button variant="outline" size="sm" disabled={page >= totalPages}>
                Next
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
