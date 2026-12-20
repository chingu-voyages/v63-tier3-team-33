import "server-only";
import { createClient } from "@supabase/supabase-js";

// The secret key bypasses RLS; usage is limited to trial management,
// recovery authorization, scheduled trial cleanup, and server-only account administration.
// Never use a NEXT_PUBLIC_ prefix.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY (see docs/signin_setup.md).");
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
