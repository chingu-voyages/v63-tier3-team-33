import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { homePathFor, type Role } from "@/lib/auth/rules";
import { createClient } from "@/lib/supabase/server";
import { nextOnboardingPath, pendingOnboardingStep, setupRequiredPath } from "./rules";
import { readOnboardingProgress } from "./event-settings-data";

/**
 * Where a signed-in user should land. An Organizer goes to their next unfinished
 * onboarding step, so finished steps are never repeated. Everyone else goes to
 * their role's home page.
 *
 * Pass in the client the caller already has (for example the one that just signed
 * the person in), so the query runs with that session.
 */
export async function homePathWithProgress(supabase: SupabaseClient, userId: string, role: Role): Promise<string> {
  if (role !== "manager") return homePathFor(role);

  return nextOnboardingPath(await readOnboardingProgress(supabase, userId));
}

/**
 * The organizer's next unfinished onboarding step, or null when there's nothing
 * left to do. Only organizers onboard: admins and guests always get null.
 */
export async function pendingOnboardingPath(user: { id: string; role: Role }): Promise<string | null> {
  if (user.role !== "manager") return null;
  const step = pendingOnboardingStep(await readOnboardingProgress(await createClient(), user.id));
  return step?.path ?? null;
}

/**
 * Organizers must finish onboarding (organisation, brand, event settings) before
 * creating events: their events use the organisation's branding and settings.
 * Sends an unfinished organizer to their next step, explaining why. Use in the
 * create-event page AND its Server Actions (actions are public endpoints).
 */
export async function requireOnboardingForEvents(user: { id: string; role: Role }): Promise<void> {
  const pending = await pendingOnboardingPath(user);
  if (pending) redirect(setupRequiredPath(pending));
}
