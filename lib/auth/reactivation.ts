import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function reactivateAccount(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.rpc("reactivate_own_account");
  if (error) {
    console.error("Could not check account status:", error.message);
    return false;
  }
  return data === true;
}
