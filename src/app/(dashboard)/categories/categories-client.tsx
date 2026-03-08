"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { createClient } from "@/lib/supabase/client";
import { Pencil, Plus, Trash2 } from "lucide-react";

type Category = {
  id: string;
  name: string;
  is_custom: boolean;
  show_on_dashboard?: boolean;
  created_by: string | null;
};

type CategoriesClientProps = {
  categories: Category[];
  currentUserId: string;
};

export function CategoriesClient({
  categories,
  currentUserId,
}: CategoriesClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const [addOpen, setAddOpen] = useState(false);
  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    setLoading(true);
    const { error } = await supabase.from("categories").insert({
      name: newName.trim(),
      is_custom: true,
      created_by: currentUserId,
    });

    if (!error) {
      setNewName("");
      setAddOpen(false);
      router.refresh();
    }
    setLoading(false);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editCategory || !editCategory.is_custom || !newName.trim()) return;

    setLoading(true);
    const { error } = await supabase
      .from("categories")
      .update({ name: newName.trim() })
      .eq("id", editCategory.id);

    if (!error) {
      setEditCategory(null);
      setNewName("");
      router.refresh();
    }
    setLoading(false);
  }

  async function handleDelete(id: string, isCustom: boolean) {
    if (!isCustom) return;
    if (!confirm("Delete this category?")) return;

    setLoading(true);
    await supabase.from("categories").delete().eq("id", id);
    setEditCategory(null);
    router.refresh();
    setLoading(false);
  }

  async function handleToggleDashboard(id: string, current: boolean) {
    const { error } = await supabase
      .from("categories")
      .update({ show_on_dashboard: !current })
      .eq("id", id);

    if (error) {
      console.error("Failed to update show_on_dashboard:", error);
      return;
    }
    router.refresh();
  }

  const customCategories = categories.filter((c) => c.is_custom);
  const builtInCategories = categories.filter((c) => !c.is_custom);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Custom Category
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-center">Dashboard</TableHead>
              <TableHead className="w-[120px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {builtInCategories.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.name}</TableCell>
                <TableCell>
                  <span className="text-muted-foreground">Built-in</span>
                </TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={c.show_on_dashboard ?? true}
                    onCheckedChange={() =>
                      handleToggleDashboard(c.id, c.show_on_dashboard ?? true)
                    }
                  />
                </TableCell>
                <TableCell />
              </TableRow>
            ))}
            {customCategories.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.name}</TableCell>
                <TableCell>
                  <span className="text-muted-foreground">Custom</span>
                </TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={c.show_on_dashboard ?? true}
                    onCheckedChange={() =>
                      handleToggleDashboard(c.id, c.show_on_dashboard ?? true)
                    }
                  />
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        setEditCategory(c);
                        setNewName(c.name);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(c.id, c.is_custom)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custom Category</DialogTitle>
            <DialogDescription>
              Create a new category for tracking spending.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="add-name">Name</Label>
                <Input
                  id="add-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Category name"
                  required
                  disabled={loading}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Adding..." : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editCategory}
        onOpenChange={(o) => !o && setEditCategory(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
            <DialogDescription>
              Rename this custom category.
            </DialogDescription>
          </DialogHeader>
          {editCategory && (
            <form onSubmit={handleEdit}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Name</Label>
                  <Input
                    id="edit-name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() =>
                    handleDelete(editCategory.id, editCategory.is_custom)
                  }
                  disabled={loading}
                >
                  Delete
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
