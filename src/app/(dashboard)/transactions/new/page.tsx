import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { TransactionForm } from "@/components/transactions/transaction-form";

export default async function NewTransactionPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <Link href="/transactions">
        <Button variant="ghost" size="sm" className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Transactions
        </Button>
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">Add Transaction</h1>
        <p className="text-muted-foreground">
          Create a new transaction, then add line items on the next page
        </p>
      </div>

      <TransactionForm />
    </div>
  );
}
