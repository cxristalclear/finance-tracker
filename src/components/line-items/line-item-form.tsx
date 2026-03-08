"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";

type UserSummary = { id: string; display_name: string | null; email: string };

type LineItemFormProps = {
  transactionId: string;
  transactionTotal: number;
  lineItemsSum: number;
  currentUserId: string;
  categories: { id: string; name: string }[];
  users: UserSummary[];
  onSuccess: () => void;
};

export function LineItemForm({
  transactionId,
  transactionTotal,
  lineItemsSum,
  currentUserId,
  categories,
  users,
  onSuccess,
}: LineItemFormProps) {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [purchasedById, setPurchasedById] = useState<string>("");

  const remaining = transactionTotal - lineItemsSum;
  const canAdd = remaining > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canAdd) return;

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0 || amt > remaining) {
      return;
    }

    setLoading(true);
    const { error } = await supabase.from("line_items").insert({
      transaction_id: transactionId,
      description,
      amount: amt,
      category: category || "Other",
      purchased_by_id: purchasedById === "__both__" ? null : purchasedById || null,
    });

    if (error) {
      setLoading(false);
      return;
    }

    setDescription("");
    setAmount("");
    setCategory("");
    setPurchasedById("");
    onSuccess();
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Item name"
            required
            disabled={loading}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0.01"
            max={remaining}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={`Max ${remaining.toFixed(2)}`}
            required
            disabled={loading || !canAdd}
          />
          <p className="text-xs text-muted-foreground">
            ${remaining.toFixed(2)} remaining
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select
            value={category || "Other"}
            onValueChange={setCategory}
            disabled={loading}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.name}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="purchasedBy">Purchased by</Label>
          <Select
            value={purchasedById}
            onValueChange={setPurchasedById}
            disabled={loading}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.id === currentUserId ? "Me" : u.display_name || u.email}
                </SelectItem>
              ))}
              <SelectItem value="__both__">Both</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button
        type="submit"
        disabled={loading || !canAdd || !description || !amount}
      >
        {loading ? "Adding..." : "Add Line Item"}
      </Button>
    </form>
  );
}
