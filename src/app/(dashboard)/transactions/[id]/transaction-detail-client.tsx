"use client";

import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { LineItemForm } from "@/components/line-items/line-item-form";
import { LineItemTable } from "@/components/line-items/line-item-table";
import { ReceiptUpload } from "@/components/receipts/receipt-upload";
import type { Transaction as TransactionType, LineItem } from "@/types/database";

type UserSummary = { id: string; display_name: string | null; email: string };

type TransactionDetailClientProps = {
  transaction: TransactionType;
  lineItems: LineItem[];
  lineItemsSum: number;
  categories: { id: string; name: string }[];
  users: UserSummary[];
  currentUserId: string;
};

export function TransactionDetailClient({
  transaction,
  lineItems,
  lineItemsSum,
  categories,
  users,
  currentUserId,
}: TransactionDetailClientProps) {
  const router = useRouter();

  function refresh() {
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Transaction Info</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={transaction.is_reconciled ? "secondary" : "outline"}>
              {transaction.is_reconciled ? "Reconciled" : "Unreconciled"}
            </Badge>
            <span className="text-lg font-semibold">
              ${Number(transaction.total_amount).toFixed(2)}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <TransactionForm
            transaction={{
              id: transaction.id,
              date: transaction.date,
              merchant: transaction.merchant,
              total_amount: Number(transaction.total_amount),
              payment_method: transaction.payment_method,
              notes: transaction.notes,
            }}
            onSuccess={refresh}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Line Items</CardTitle>
          <p className="text-sm text-muted-foreground">
            Total: ${lineItemsSum.toFixed(2)} / $
            {Number(transaction.total_amount).toFixed(2)}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <LineItemTable
            lineItems={lineItems}
            categories={categories}
            users={users}
            currentUserId={currentUserId}
            onUpdate={refresh}
          />
          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-3">Add Line Item</h3>
            <LineItemForm
              transactionId={transaction.id}
              transactionTotal={Number(transaction.total_amount)}
              lineItemsSum={lineItemsSum}
              currentUserId={currentUserId}
              categories={categories}
              users={users}
              onSuccess={refresh}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upload Receipt</CardTitle>
          <p className="text-sm text-muted-foreground">
            Upload a receipt image to auto-extract line items via OCR.
          </p>
        </CardHeader>
        <CardContent>
          <ReceiptUpload
            transactionId={transaction.id}
            transactionTotal={Number(transaction.total_amount)}
            currentUserId={currentUserId}
            categories={categories}
            users={users}
            onSuccess={refresh}
          />
        </CardContent>
      </Card>
    </div>
  );
}
