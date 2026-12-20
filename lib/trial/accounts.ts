import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { buildTrialSeed } from "./sample-data";
import { MAX_ACTIVE_TRIALS, TRIAL_NAME, trialEmail } from "./rules";
import { cleanUpExpiredTrials, deleteTrial, isTrialUser } from "./cleanup";

// Guest trials (SCRUM-33). Each visitor gets a throwaway organizer account with
// sample data. The secret key is only used for Auth (create, sign in, delete)
// and logo files. It has no table grants, so the sample data is added through
// the trial user's own session and the normal access rules apply. Every
// function that changes an existing account first checks it really is a
// trial, so a real account can never be reset or deleted here.

export type StartTrialResult = { ok: true } | { ok: false; reason: "unavailable" | "busy" };

export async function startTrial(): Promise<StartTrialResult> {
  let admin: SupabaseClient;
  try {
    admin = createAdminClient();
  } catch {
    console.error("[trial] SUPABASE_SECRET_KEY is not set.");
    return { ok: false, reason: "unavailable" };
  }
  const active = await cleanUpExpiredTrials(admin, new Date());
  if (active === null) return { ok: false, reason: "unavailable" };
  if (active >= MAX_ACTIVE_TRIALS) return { ok: false, reason: "busy" };
  return (await openTrial(admin)) ? { ok: true } : { ok: false, reason: "unavailable" };
}

// Swaps this browser onto a fresh trial, then deletes the old one.
export async function resetTrial(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!(await isTrialUser(admin, userId))) return false;
  if (!(await openTrial(admin))) return false;
  await deleteTrial(admin, userId);
  return true;
}

async function openTrial(admin: SupabaseClient): Promise<boolean> {
  const email = trialEmail(crypto.randomUUID());
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    // The profile trigger reads role and full_name from here, making this a finished organizer profile.
    user_metadata: { role: "manager", full_name: TRIAL_NAME },
    app_metadata: { trial: true },
  });
  if (error || !data.user) {
    console.error(`[trial] Could not create the trial account: ${error?.message ?? "no user returned"}`);
    return false;
  }
  const userId = data.user.id;

  // Sign in without a password: generateLink only returns the token (no email
  // is sent) and verifying it here sets this browser's session cookies.
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const supabase = await createClient({ remember: false });
  const { error: signInError } = linkError
    ? { error: linkError }
    : await supabase.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
  if (signInError) {
    console.error(`[trial] Could not sign in to the trial account: ${signInError.message}`);
    await deleteTrial(admin, userId);
    return false;
  }

  if (!(await seed(supabase, userId))) {
    await supabase.auth.signOut({ scope: "local" });
    await deleteTrial(admin, userId);
    return false;
  }
  return true;
}
export async function endTrial(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  return deleteTrial(admin, userId);
}

// `supabase` is signed in as the trial user, so these inserts go through RLS.
async function seed(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const rows = buildTrialSeed(userId, new Date());
  const inserts = [
    { table: "organisations", insert: () => supabase.from("organisations").insert(rows.organisation) },
    { table: "events", insert: () => supabase.from("events").insert(rows.events) },
    { table: "event_comparison_data", insert: () => supabase.from("event_comparison_data").insert(rows.comparisons) },
    { table: "event_reports", insert: () => supabase.from("event_reports").insert(rows.reports) },
  ];
  for (const { table, insert } of inserts) {
    const { error } = await insert();
    if (error) {
      console.error(`[trial] Could not add sample ${table}: ${error.message}`);
      return false;
    }
  }
  return true;
}
