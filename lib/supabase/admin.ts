import "server-only";
import { createClient } from "@supabase/supabase-js";

// Admin client: it skips every access rule, so only lib/trial/accounts.ts may
// use it (trial.test.ts checks this). The secret key must never get a
// NEXT_PUBLIC_ prefix, or it would be sent to the browser.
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
