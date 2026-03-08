import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { TransactionDetailClient } from "./transaction-detail-client";
import { shouldReconcile } from "@/lib/reconciliation";

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: transaction, error: txError } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", id)
    .single();

  if (txError || !transaction) notFound();

  const { data: lineItems } = await supabase
    .from("line_items")
    .select("*")
    .eq("transaction_id", id)
    .order("created_at");

  const { data: categories } = await supabase
    .from("categories")
    .select("id, name")
    .order("name");

  const { data: users } = await supabase
    .from("users")
    .select("id, display_name, email");

  const lineItemsSum = (lineItems ?? []).reduce(
    (sum, li) => sum + Number(li.amount),
    0
  );
  const reconciled = shouldReconcile(
    lineItemsSum,
    Number(transaction.total_amount)
  );

  if (!transaction.is_reconciled && reconciled) {
    await supabase
      .from("transactions")
      .update({ is_reconciled: true })
      .eq("id", id);
  } else if (transaction.is_reconciled && !reconciled) {
    await supabase
      .from("transactions")
      .update({ is_reconciled: false })
      .eq("id", id);
  }

  const categoriesList = categories ?? [];
  const usersList = users ?? [];

  return (
    <div className="space-y-6">
      <Link href="/transactions">
        <Button variant="ghost" size="sm" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Transactions
        </Button>
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">Transaction Details</h1>
        <p className="text-muted-foreground">
          {transaction.merchant} • {transaction.date}
        </p>
      </div>

      <TransactionDetailClient
        transaction={transaction}
        lineItems={lineItems ?? []}
        lineItemsSum={lineItemsSum}
        categories={categoriesList}
        users={usersList}
        currentUserId={user.id}
      />
    </div>
  );
}
