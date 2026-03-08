import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type ImportRow = {
  date: string;
  merchant: string;
  amount: number;
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { rows }: { rows: ImportRow[] } = await request.json();

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "No rows to import" }, { status: 400 });
    }

    // Filter out non-spending rows (positive amounts are deposits/credits)
    const spendingRows = rows.filter((r) => r.amount > 0 && r.merchant);

    const transactions = spendingRows.map((r) => ({
      user_id: user.id,
      date: r.date,
      merchant: r.merchant.trim(),
      total_amount: r.amount,
      is_reconciled: false,
    }));

    const { data, error } = await supabase
      .from("transactions")
      .insert(transactions)
      .select("id");

    if (error) {
      console.error("Import error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      imported: data?.length ?? 0,
      skipped: rows.length - spendingRows.length,
    });
  } catch (err) {
    console.error("Import route error:", err);
    return NextResponse.json(
      { error: "Failed to import transactions" },
      { status: 500 }
    );
  }
}
