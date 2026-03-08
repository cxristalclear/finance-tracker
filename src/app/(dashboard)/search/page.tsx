import { createClient } from "@/lib/supabase/server";
import { SearchClient } from "./search-client";

export default async function SearchPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: usersData } = await supabase
    .from("users")
    .select("id, display_name, email");

  return (
    <SearchClient
      users={usersData ?? []}
      currentUserId={user?.id ?? ""}
    />
  );
}
