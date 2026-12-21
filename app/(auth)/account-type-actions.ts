"use server";

// The one-time role choice for a new Google user (SCRUM-12).
//
// Google doesn't know our roles, and profiles are read-only to normal users so
// nobody can promote themselves. The database function choose_account_type()
// sets the first role: once, manager or guest only. Afterwards the user can
// switch between the two with switch_own_role() (see role-actions.ts).

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireTrialAccess } from "@/lib/auth/session";
import { AUTH_MESSAGES, isRole } from "@/lib/auth/rules";
import { safeNextPath, validateGoogleAccountChoice } from "@/lib/auth/oauth";
import { homePathWithProgress } from "@/lib/onboarding/progress";

export type ChooseAccountTypeState = { error?: string; termsError?: string };

export async function chooseAccountType(
  _prev: ChooseAccountTypeState,
  formData: FormData,
): Promise<ChooseAccountTypeState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/sign-in");
  await requireTrialAccess(supabase);

  const { data: current, error: currentError } = await supabase
    .from("profiles")
    .select("role, role_chosen")
    .eq("id", data.claims.sub)
    .maybeSingle<{ role: string; role_chosen: boolean }>();
  if (currentError || !current || !isRole(current.role)) return { error: AUTH_MESSAGES.generic };

  const next = safeNextPath(String(formData.get("next") ?? ""), "");
  if (current.role_chosen) redirect(next || (await homePathWithProgress(supabase, data.claims.sub, current.role)));

  const chosen = String(formData.get("accountType") ?? "");
  const validation = validateGoogleAccountChoice(chosen, formData.get("acceptTerms") === "on");
  if (validation.error || validation.termsError) return validation;

  const { error: metadataError } = await supabase.auth.updateUser({
    data: {
      terms_accepted_at: new Date().toISOString(),
      marketing_opt_in: formData.get("marketingOptIn") === "on",
    },
  });
  if (metadataError) return { error: AUTH_MESSAGES.generic };

  const { error } = await supabase.rpc("choose_account_type", { chosen });
  if (error) return { error: AUTH_MESSAGES.generic };

  // `false` means the role was already chosen (e.g. a second tab, or a returning
  // user opening this page). Don't treat that as an error: their role is
  // untouched, so just send them where they belong.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, role_chosen")
    .eq("id", data.claims.sub)
    .maybeSingle<{ role: string; role_chosen: boolean }>();
  if (profileError || !profile || !profile.role_chosen || !isRole(profile.role)) {
    return { error: AUTH_MESSAGES.generic };
  }

  const role = profile.role;
  redirect(next || (await homePathWithProgress(supabase, data.claims.sub, role)));
}
