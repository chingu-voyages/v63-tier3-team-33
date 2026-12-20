import type { SupabaseClient } from "@supabase/supabase-js";

export async function readTrialAccess(supabase: SupabaseClient): Promise<"active" | "expired" | "regular" | "missing"> {
  const { data, error } = await supabase.rpc("trial_access_status");
  if (error) throw new Error(`Could not check trial access: ${error.message}`);
  if (data !== "active" && data !== "expired" && data !== "regular" && data !== "missing") {
    throw new Error("Invalid trial access status");
  }
  return data;
}
