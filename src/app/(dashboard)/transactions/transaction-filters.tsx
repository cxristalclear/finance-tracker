"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCallback } from "react";

type TransactionFiltersProps = {
  dateFrom?: string;
  dateTo?: string;
  reconciled?: string;
};

export function TransactionFilters({
  dateFrom,
  dateTo,
  reconciled,
}: TransactionFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(searchParams);
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete("page");
      router.push(`/transactions?${next.toString()}`);
    },
    [router, searchParams]
  );

  return (
    <div className="flex flex-wrap gap-4 items-end">
      <div className="space-y-2">
        <Label htmlFor="dateFrom">From date</Label>
        <Input
          id="dateFrom"
          type="date"
          value={dateFrom ?? ""}
          onChange={(e) => updateParam("dateFrom", e.target.value || null)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dateTo">To date</Label>
        <Input
          id="dateTo"
          type="date"
          value={dateTo ?? ""}
          onChange={(e) => updateParam("dateTo", e.target.value || null)}
        />
      </div>
      <div className="space-y-2">
        <Label>Status</Label>
        <Select
          value={reconciled ?? "all"}
          onValueChange={(v) =>
            updateParam("reconciled", v === "all" ? null : v)
          }
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="true">Reconciled</SelectItem>
            <SelectItem value="false">Unreconciled</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
