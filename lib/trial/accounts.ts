import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { LOGO_BUCKET } from "@/lib/onboarding/branding-rules";
import { buildTrialSeed } from "./sample-data";
import { MAX_ACTIVE_TRIALS, TRIAL_NAME, isExpired, isTrialClaims, trialEmail } from "./rules";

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
  try {
    if (!(await deleteTrial(admin, userId))) console.error("[trial] Could not clean up the previous trial.");
  } catch (error) {
    console.error("[trial] Could not clean up the previous trial.", error);
  }
  return true;
}

async function openTrial(admin: SupabaseClient): Promise<boolean> {
  const email = trialEmail(crypto.randomUUID());
  let result;
  try {
    result = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      // The profile trigger reads role and full_name from here, making this a finished organizer profile.
      user_metadata: { role: "manager", full_name: TRIAL_NAME },
      app_metadata: { trial: true },
    });
  } catch (error) {
    console.error("[trial] Could not create the trial account.", error);
    return false;
  }
  const { data, error } = result;
  if (error || !data.user) {
    console.error(`[trial] Could not create the trial account: ${error?.message ?? "no user returned"}`);
    if (data.user) {
      try {
        if (!(await deleteTrial(admin, data.user.id))) console.error("[trial] Could not clean up the failed trial.");
      } catch (cleanupError) {
        console.error("[trial] Could not clean up the failed trial.", cleanupError);
      }
    }
    return false;
  }
  const userId = data.user.id;
  let supabase: SupabaseClient | undefined;
  let signedIn = false;
  let complete = false;
  try {
    // The magic link returns a token without sending email.
    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (linkError) {
      console.error(`[trial] Could not sign in to the trial account: ${linkError.message}`);
      return false;
    }
    supabase = await createClient({ remember: false });
    const { error: signInError } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: link.properties.hashed_token });
    if (signInError) {
      console.error(`[trial] Could not sign in to the trial account: ${signInError.message}`);
      return false;
    }
    signedIn = true;
    if (!(await seed(supabase, userId))) return false;
    complete = true;
    return true;
  } catch (error) {
    console.error("[trial] Could not initialize the trial account.", error);
    return false;
  } finally {
    if (!complete) {
      if (signedIn && supabase) {
        try {
          const { error } = await supabase.auth.signOut({ scope: "local" });
          if (error) console.error(`[trial] Could not sign out of the failed trial: ${error.message}`);
        } catch (error) {
          console.error("[trial] Could not sign out of the failed trial.", error);
        }
      }
      try {
        if (!(await deleteTrial(admin, userId))) console.error("[trial] Could not clean up the failed trial.");
      } catch (error) {
        console.error("[trial] Could not clean up the failed trial.", error);
      }
    }
  }
}

export async function endTrial(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  if (!(await isTrialUser(admin, userId))) return false;
  return deleteTrial(admin, userId);
}

// Deletes trials past their time limit and returns how many are still active,
// or null if the accounts couldn't be listed.
async function cleanUpExpiredTrials(admin: SupabaseClient, now: Date): Promise<number | null> {
  const perPage = 1000;
  let active = 0;
  const expired: string[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      console.error(`[trial] Could not list accounts: ${error.message}`);
      return null;
    }
    for (const user of data.users) {
      if (!isTrialClaims(user)) continue;
      if (isExpired(user.created_at, now)) expired.push(user.id);
      else active++;
    }
    if (data.users.length < perPage) break;
  }
  for (const userId of expired) {
    try {
      await deleteTrial(admin, userId, now);
    } catch (error) {
      console.error("[trial] Could not clean up an expired trial.", error);
    }
  }
  return active;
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

async function isTrialUser(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error) console.error(`[trial] Could not verify trial account: ${error.message}`);
  return !error && isTrialClaims(data.user);
}

// Deleting the user removes the profile, organisation, events, reports and
// comparison data (all `on delete cascade`). Uploaded logos are files, not
// rows, so they're removed first.
async function deleteTrial(admin: SupabaseClient, userId: string, expiredAt?: Date): Promise<boolean> {
  const { data, error: lookupError } = await admin.auth.admin.getUserById(userId);
  if (lookupError) {
    if (lookupError.status === 404) return true;
    console.error(`[trial] Could not verify trial account: ${lookupError.message}`);
    return false;
  }
  if (!isTrialClaims(data.user)) {
    console.error("[trial] Refusing to delete an account without the trial flag.");
    return false;
  }
  if (expiredAt && !isExpired(data.user.created_at, expiredAt)) return true;
  if (!(await removeLogos(admin, userId))) return false;
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error && error.status !== 404) console.error(`[trial] Could not delete trial account: ${error.message}`);
  return !error || error.status === 404;
}

async function removeLogos(admin: SupabaseClient, userId: string): Promise<boolean> {
  const bucket = admin.storage.from(LOGO_BUCKET);
  const folders = [userId];
  const files: string[] = [];
  while (folders.length) {
    const folder = folders.pop()!;
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await bucket.list(folder, { limit: 100, offset });
      if (error) {
        console.error(`[trial] Could not list trial logos: ${error.message}`);
        return false;
      }
      for (const item of data) {
        const path = `${folder}/${item.name}`;
        if (item.id === null) folders.push(path);
        else files.push(path);
      }
      if (data.length < 100) break;
    }
  }
  for (let i = 0; i < files.length; i += 100) {
    const { error } = await bucket.remove(files.slice(i, i + 100));
    if (error) {
      console.error(`[trial] Could not delete trial logos: ${error.message}`);
      return false;
    }
  }
  return true;
}
