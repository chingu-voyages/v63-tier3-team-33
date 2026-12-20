import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { homePathFor, type Role } from "@/lib/auth/rules";
import { nextOnboardingPath } from "./rules";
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
