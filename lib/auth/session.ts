import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { homePathFor, isRole, isSelfServiceRole, type Role } from "./rules";
import { isDemoVisitor } from "./signin";
import { readTrialAccess } from "@/lib/trial/access";

type ProfileRow = { full_name: string; avatar_url: string | null; role: string; role_chosen: boolean };

export type CurrentUser = {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  role: Role;
  /** A guest trial account (see lib/trial). */
  isTrial: boolean;
};

export async function requireTrialAccess(supabase: SupabaseClient): Promise<"active" | "regular"> {
  const status = await readTrialAccess(supabase);
  if (status === "expired") redirect("/sign-in?trial_expired=1");
  if (status === "missing") redirect("/sign-in");
  return status;
}

/**
 * Picks the landing page right after sign-in/verification, using the metadata
 * Supabase already returned (no extra DB query).
 *
 * Users can edit their own `user_metadata`, so this is NEVER used for access
 * control. Only self-service roles are honoured here; an admin (whose role
 * lives in the DB, not metadata) lands on the dashboard, which is correct.
 * If someone tampers with it, the destination's requireUser() check sends
 * them to the right place.
 */
export function landingPathFor(user: User): string {
  const claimed: unknown = user.user_metadata?.role;
  return homePathFor(isSelfServiceRole(claimed) ? claimed : "guest");
}

/**
 * The real permission check. Roles come from `public.profiles`; only admins
 * can modify roles (enforced by RLS and the profile update function).
 *
 * Use at the top of every protected Server Component or Server Action:
 *   requireUser()                    -> any signed-in, verified user
 *   requireUser("manager", "admin")  -> only those roles
 *
 * Admins are NOT allowed implicitly: list "admin" wherever they should have
 * access. Being explicit keeps each page's access rule readable in one place.
 *
 * Signed-out users go to /sign-in; users without a permitted role go to their
 * own home page.
 */
export async function requireUser(...allowed: Role[]): Promise<CurrentUser> {
  // Who's signed in is different on every request, so this must never run
  // while Next.js prerenders. Supabase reads the clock (`Date.now()`) to check
  // whether the session has expired; without this line `next dev` throws
  // "encountered the unstable value Date.now()" on every protected page.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/sign-in");

  // Never let an anonymous Supabase session act as an account. (Guest trials
  // are real accounts created by the server; see lib/trial. This is the safety
  // net in case anonymous sign-ins are ever switched on.)
  if (isDemoVisitor(data.claims)) redirect("/sign-in");

  const trialAccess = await requireTrialAccess(supabase);

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role, role_chosen")
    .eq("id", userId)
    .maybeSingle<ProfileRow>();
  const role = profile?.role;
  if (!profile || !isRole(role)) redirect("/sign-in");

  // A brand-new Google user is a placeholder "guest" until they pick an
  // account type. Without this check they could skip that step by typing
  // /dashboard into the address bar.
  if (!profile.role_chosen) redirect("/choose-account-type");

  if (allowed.length > 0 && !allowed.includes(role)) {
    redirect(homePathFor(role));
  }
  return { id: userId, fullName: profile.full_name, avatarUrl: profile.avatar_url, role, isTrial: trialAccess === "active" };
}

