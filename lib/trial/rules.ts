// Pure rules for the guest trial (SCRUM-33). No Supabase or framework imports,
// so they're unit tested in trial.test.ts.

export const TRIAL_HOURS = 24;
export const MAX_ACTIVE_TRIALS = 50;
export const TRIAL_NAME = "Guest organizer";

// `.invalid` is reserved and can never receive mail, so no message is ever delivered.
export function trialEmail(id: string): string {
  return `trial-${id}@trial.invalid`;
}

// Only the server can write app_metadata. user_metadata is editable by the
// user, so it must never decide whether an account is a trial.
export function isTrialClaims(claims: { app_metadata?: unknown } | null | undefined): boolean {
  const meta = claims?.app_metadata;
  return !!meta && typeof meta === "object" && "trial" in meta && meta.trial === true;
}

export function isExpired(createdAt: string, now: Date): boolean {
  const created = Date.parse(createdAt);
  return !Number.isFinite(created) || now.getTime() - created >= TRIAL_HOURS * 60 * 60 * 1000;
}
