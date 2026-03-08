"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileSpreadsheet, Check } from "lucide-react";
import {
  parseCsv,
  autoDetectMapping,
  normalizeDate,
  normalizeAmount,
  type CsvRow,
  type ColumnMapping,
} from "@/lib/csv/parser";

type Step = "upload" | "map" | "preview" | "done";

export function ImportClient() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("upload");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: "",
    merchant: "",
    amount: "",
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    imported: number;
    skipped: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    try {
      const { headers: h, rows: r } = await parseCsv(file);
      setHeaders(h);
      setRows(r);

      const detected = autoDetectMapping(h);
      if (detected) {
        setMapping(detected);
        setStep("preview");
      } else {
        setStep("map");
      }
    } catch {
      setError("Failed to parse CSV file.");
    }
  }, []);

  function handleMappingDone() {
    if (!mapping.date || !mapping.merchant || !mapping.amount) {
      setError("Please map all three columns.");
      return;
    }
    setError(null);
    setStep("preview");
  }

  const previewRows = rows.slice(0, 10).map((row) => ({
    date: normalizeDate(row[mapping.date] ?? ""),
    merchant: (row[mapping.merchant] ?? "").trim(),
    amount: normalizeAmount(row[mapping.amount] ?? ""),
    isDeposit: parseFloat((row[mapping.amount] ?? "0").replace(/[^0-9.\-]/g, "")) > 0,
  }));

  async function handleImport() {
    setLoading(true);
    setError(null);

    const allRows = rows.map((row) => ({
      date: normalizeDate(row[mapping.date] ?? ""),
      merchant: (row[mapping.merchant] ?? "").trim(),
      amount: normalizeAmount(row[mapping.amount] ?? ""),
    }));

    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: allRows }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed");
        setLoading(false);
        return;
      }

      setResult(data);
      setStep("done");
    } catch {
      setError("Network error during import.");
    }
    setLoading(false);
  }

  if (step === "done" && result) {
    return (
      <Card>
        <CardContent className="pt-6 text-center space-y-4">
          <div className="flex justify-center">
            <div className="rounded-full bg-green-100 dark:bg-green-900 p-3">
              <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h2 className="text-lg font-semibold">Import Complete</h2>
          <p className="text-muted-foreground">
            {result.imported} transactions imported, {result.skipped} skipped
            (deposits/credits).
          </p>
          <Button onClick={() => router.push("/transactions")}>
            View Transactions
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-md">
          {error}
        </div>
      )}

      {step === "upload" && (
        <Card>
          <CardHeader>
            <CardTitle>Upload CSV File</CardTitle>
          </CardHeader>
          <CardContent>
            <label
              htmlFor="csv-upload"
              className="flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-lg p-10 cursor-pointer hover:bg-muted/50 transition-colors"
            >
              <FileSpreadsheet className="h-10 w-10 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Click to upload or drag a CSV file
              </span>
              <Input
                id="csv-upload"
                type="file"
                accept=".csv"
                onChange={handleFile}
                className="hidden"
              />
            </label>
          </CardContent>
        </Card>
      )}

      {step === "map" && (
        <Card>
          <CardHeader>
            <CardTitle>Map Columns</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              We couldn&apos;t auto-detect the format. Map the columns below.
            </p>
            {(["date", "merchant", "amount"] as const).map((field) => (
              <div key={field} className="space-y-2">
                <Label className="capitalize">{field}</Label>
                <Select
                  value={mapping[field]}
                  onValueChange={(v) =>
                    setMapping((m) => ({ ...m, [field]: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={`Select ${field} column`} />
                  </SelectTrigger>
                  <SelectContent>
                    {headers.map((h) => (
                      <SelectItem key={h} value={h}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
            <Button onClick={handleMappingDone}>Continue</Button>
          </CardContent>
        </Card>
      )}

      {step === "preview" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Preview ({rows.length} rows total)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Showing first 10 rows. Deposits/credits (positive amounts) will
                be skipped.
              </p>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Merchant</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewRows.map((r, i) => (
                      <TableRow
                        key={i}
                        className={r.isDeposit ? "opacity-50" : ""}
                      >
                        <TableCell>{r.date}</TableCell>
                        <TableCell className="max-w-[300px] truncate">
                          {r.merchant}
                        </TableCell>
                        <TableCell className="text-right">
                          ${r.amount.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          {r.isDeposit ? (
                            <span className="text-xs text-muted-foreground">
                              Skip (deposit)
                            </span>
                          ) : (
                            <span className="text-xs text-green-600">
                              Import
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setStep("upload");
                setRows([]);
                setHeaders([]);
              }}
            >
              Start Over
            </Button>
            <Button onClick={handleImport} disabled={loading}>
              {loading ? "Importing..." : `Import ${rows.length} Transactions`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
