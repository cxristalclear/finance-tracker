import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ImportClient } from "./import-client";

export default async function ImportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Import CSV</h1>
        <p className="text-muted-foreground">
          Upload a bank CSV to create transactions. RBFCU format is auto-detected.
        </p>
      </div>
      <ImportClient />
    </div>
  );
}
