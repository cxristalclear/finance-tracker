"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type TransactionFormProps = {
  transaction?: {
    id: string;
    date: string;
    merchant: string;
    total_amount: number;
    payment_method: string | null;
    notes: string | null;
  };
  onSuccess?: () => void;
};

export function TransactionForm({
  transaction,
  onSuccess,
}: TransactionFormProps) {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(transaction?.date ?? new Date().toISOString().slice(0, 10));
  const [merchant, setMerchant] = useState(transaction?.merchant ?? "");
  const [totalAmount, setTotalAmount] = useState(
    transaction?.total_amount?.toString() ?? ""
  );
  const [paymentMethod, setPaymentMethod] = useState(
    transaction?.payment_method ?? ""
  );
  const [notes, setNotes] = useState(transaction?.notes ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }

    const amount = parseFloat(totalAmount);
    if (isNaN(amount) || amount <= 0) {
      setError("Please enter a valid amount");
      setLoading(false);
      return;
    }

    if (transaction) {
      const { error: updateError } = await supabase
        .from("transactions")
        .update({
          date,
          merchant,
          total_amount: amount,
          payment_method: paymentMethod || null,
          notes: notes || null,
        })
        .eq("id", transaction.id);

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }
    } else {
      const { data: newTx, error: insertError } = await supabase
        .from("transactions")
        .insert({
          user_id: user.id,
          date,
          merchant,
          total_amount: amount,
          payment_method: paymentMethod || null,
          notes: notes || null,
        })
        .select("id")
        .single();

      if (insertError) {
        setError(insertError.message);
        setLoading(false);
        return;
      }

      if (newTx) {
        router.push(`/transactions/${newTx.id}`);
        router.refresh();
        onSuccess?.();
        return;
      }
    }

    router.refresh();
    onSuccess?.();
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="merchant">Merchant</Label>
          <Input
            id="merchant"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="Store name"
            required
            disabled={loading}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="totalAmount">Total Amount</Label>
          <Input
            id="totalAmount"
            type="number"
            step="0.01"
            min="0"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder="0.00"
            required
            disabled={loading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="paymentMethod">Payment Method (optional)</Label>
          <Input
            id="paymentMethod"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            placeholder="Credit card, debit, etc."
            disabled={loading}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Input
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any notes"
          disabled={loading}
        />
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Saving..." : transaction ? "Update Transaction" : "Create Transaction"}
      </Button>
    </form>
  );
}
