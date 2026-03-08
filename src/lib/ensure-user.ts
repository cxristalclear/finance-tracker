import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * Ensure the authenticated user has a row in public.users.
 * This handles the case where a user signed up before the
 * on_auth_user_created trigger was in place.
 */
export async function ensureUserExists(
  supabase: SupabaseClient,
  user: User
) {
  const { data } = await supabase
    .from("users")
    .select("id")
    .eq("id", user.id)
    .single();

  if (!data) {
    const displayName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split("@")[0] ||
      "User";

    await supabase.from("users").upsert({
      id: user.id,
      email: user.email!,
      display_name: displayName,
    });
  }
}
