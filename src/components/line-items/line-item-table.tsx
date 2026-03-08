"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Pencil, Trash2 } from "lucide-react";
import type { LineItem as LineItemType } from "@/types/database";

type LineItemWithPurchaser = LineItemType & {
  purchaser_display?: string;
};

type LineItemTableProps = {
  lineItems: LineItemWithPurchaser[];
  categories: { id: string; name: string }[];
  users: { id: string; display_name: string | null; email: string }[];
  currentUserId: string;
  onUpdate: () => void;
};

export function LineItemTable({
  lineItems,
  categories,
  users,
  currentUserId,
  onUpdate,
}: LineItemTableProps) {
  const supabase = createClient();
  const [editing, setEditing] = useState<LineItemWithPurchaser | null>(null);
  const [loading, setLoading] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [purchasedById, setPurchasedById] = useState<string>("");

  function openEdit(item: LineItemWithPurchaser) {
    setEditing(item);
    setDescription(item.description);
    setAmount(item.amount.toString());
    setCategory(item.category);
    setPurchasedById(item.purchased_by_id ?? "__both__");
  }

  async function handleSave() {
    if (!editing) return;

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return;

    setLoading(true);
    await supabase
      .from("line_items")
      .update({
        description,
        amount: amt,
        category,
        purchased_by_id: purchasedById === "__both__" ? null : purchasedById,
      })
      .eq("id", editing.id);

    setLoading(false);
    setEditing(null);
    onUpdate();
  }

  async function handleDelete(id: string) {
    setLoading(true);
    await supabase.from("line_items").delete().eq("id", id);
    setLoading(false);
    setEditing(null);
    onUpdate();
  }

  async function handleCategoryChange(itemId: string, newCategory: string) {
    setLoading(true);
    await supabase.from("line_items").update({ category: newCategory }).eq("id", itemId);
    setLoading(false);
    onUpdate();
  }

  async function handlePurchasedByChange(itemId: string, newValue: string) {
    setLoading(true);
    await supabase
      .from("line_items")
      .update({ purchased_by_id: newValue === "__both__" ? null : newValue })
      .eq("id", itemId);
    setLoading(false);
    onUpdate();
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Purchased by</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-16 text-center text-muted-foreground">
                  No line items yet. Add one below.
                </TableCell>
              </TableRow>
            ) : (
              lineItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right">
                    ${Number(item.amount).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={item.category}
                      onValueChange={(v) => handleCategoryChange(item.id, v)}
                      disabled={loading}
                    >
                      <SelectTrigger className="h-9 w-[130px] border-0 bg-transparent shadow-none hover:bg-muted/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.name}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={item.purchased_by_id ?? "__both__"}
                      onValueChange={(v) => handlePurchasedByChange(item.id, v)}
                      disabled={loading}
                    >
                      <SelectTrigger className="h-9 w-[100px] border-0 bg-transparent shadow-none hover:bg-muted/50">
                        <SelectValue />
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
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEdit(item)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Line Item</DialogTitle>
            <DialogDescription>
              Update the line item details.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Input
                  id="edit-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-amount">Amount</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={category}
                  onValueChange={setCategory}
                  disabled={loading}
                >
                  <SelectTrigger>
                    <SelectValue />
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
              <div className="space-y-2">
                <Label>Purchased by</Label>
                <Select
                  value={purchasedById}
                  onValueChange={setPurchasedById}
                  disabled={loading}
                >
                  <SelectTrigger>
                    <SelectValue />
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
          )}
          <DialogFooter>
            {editing && (
              <Button
                variant="destructive"
                onClick={() => handleDelete(editing.id)}
                disabled={loading}
              >
                Delete
              </Button>
            )}
            <Button onClick={handleSave} disabled={loading}>
              {loading ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
