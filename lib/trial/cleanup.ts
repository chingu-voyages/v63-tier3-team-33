import type { SupabaseClient } from "@supabase/supabase-js";
import { LOGO_BUCKET } from "../onboarding/branding-rules.ts";
import { isExpired, isTrialClaims } from "./rules.ts";

export async function isTrialUser(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error) {
    console.error(`[trial] Could not verify trial account: ${error.message}`);
    return false;
  }
  if (!data.user) {
    console.error("[trial] Could not verify trial account: no user returned");
    return false;
  }
  return isTrialClaims(data.user);
}

export async function cleanUpExpiredTrials(admin: SupabaseClient, now: Date): Promise<number | null> {
  const perPage = 1000;
  const expired: string[] = [];
  let active = 0;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      console.error(`[trial] Could not list accounts: ${error.message}`);
      return null;
    }
    for (const user of data.users) {
      if (!isTrialClaims(user)) continue;
      if (!Number.isFinite(Date.parse(user.created_at))) {
        console.error("[trial] Could not determine a trial account's creation time.");
        active++;
        continue;
      }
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

export async function deleteTrial(admin: SupabaseClient, userId: string, expiredAt?: Date): Promise<boolean> {
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error?.status === 404) return true;
  if (error || !data.user) {
    console.error(`[trial] Could not verify trial account: ${error?.message ?? "no user returned"}`);
    return false;
  }
  if (!isTrialClaims(data.user)) return false;
  if (expiredAt) {
    if (!Number.isFinite(Date.parse(data.user.created_at))) {
      console.error("[trial] Could not determine a trial account's creation time.");
      return false;
    }
    if (!isExpired(data.user.created_at, expiredAt)) return true;
  }
  if (!(await removeLogos(admin, userId))) return false;
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError && deleteError.status !== 404) console.error(`[trial] Could not delete trial account: ${deleteError.message}`);
  return !deleteError || deleteError.status === 404;
}

async function removeLogos(admin: SupabaseClient, userId: string): Promise<boolean> {
  const bucket = admin.storage.from(LOGO_BUCKET);
  const paths: string[] = [];
  const folders = [userId];
  const limit = 100;
  while (folders.length) {
    const folder = folders.pop();
    if (!folder) continue;
    for (let offset = 0; ; offset += limit) {
      const { data, error } = await bucket.list(folder, { limit, offset });
      if (error) {
        console.error(`[trial] Could not list trial logos: ${error.message}`);
        return false;
      }
      for (const file of data) {
        if (!file.name || file.name === "." || file.name === ".." || /[/\\]/.test(file.name)) {
          console.error("[trial] Invalid trial logo name.");
          return false;
        }
        const path = `${folder}/${file.name}`;
        if (file.id === null) folders.push(path);
        else paths.push(path);
      }
      if (data.length < limit) break;
    }
  }
  for (let offset = 0; offset < paths.length; offset += limit) {
    const { error } = await bucket.remove(paths.slice(offset, offset + limit));
    if (error) {
      console.error(`[trial] Could not remove trial logos: ${error.message}`);
      return false;
    }
  }
  return true;
}
