"use server";

// Email + password sign-in, sign-out (SCRUM-10) and "Try the demo" (SCRUM-33).
//
// Supabase Auth checks the password (it stores only a hash) and rate-limits
// attempts per IP. We add validation, the account-type check, the
// Remember Me session lifetime and role-based redirects.

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clearPendingVerification, setPendingVerification } from "@/lib/auth/pending-verification";
import { AUTH_MESSAGES, authErrorMessage, hasErrors, isRole, type Role } from "@/lib/auth/rules";
import {
  accountTypeMismatch,
  isDemoVisitor,
  readSignInForm,
  signInRoleSwitch,
  validateSignIn,
  type SignInErrors,
} from "@/lib/auth/signin";
import { homePathWithProgress } from "@/lib/onboarding/progress";
import { reactivateAccount } from "@/lib/auth/reactivation";
import { startTrial } from "@/lib/trial/accounts";
import { inviteReturnPath, scannerReturnPath } from "@/lib/qr/rules";

export type SignInState = {
  message?: string;
  errors?: SignInErrors;
  /** Echoed back so the form keeps what was typed. The password never is. */
  values?: { email: string; accountType: string; rememberMe: boolean };
};

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const input = readSignInForm(formData);
  const values = { email: input.email, accountType: input.accountType, rememberMe: input.rememberMe };

  const errors = validateSignIn(input);
  if (hasErrors(errors)) return { errors, values };

  // `remember` decides how long the session cookies live (see lib/auth/signin.ts).
  const supabase = await createClient({ remember: input.rememberMe });
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
    options: input.captchaToken ? { captchaToken: input.captchaToken } : undefined,
  });

  if (error?.code === "email_not_confirmed") {
    // Right password, but the email was never verified. Send a fresh code and
    // continue on the verification screen. (If we're rate limited, the last
    // code is still valid.)
    await supabase.auth.resend({ type: "signup", email: input.email });
    await setPendingVerification(input.email);
    redirect("/verify-email");
  }
  // Wrong password and unknown email get the SAME message and status, so this
  // form can't be used to find out which emails are registered.
  if (error || !data.user) {
    return { message: error ? authErrorMessage(error) : AUTH_MESSAGES.generic, values };
  }
  if (!(await reactivateAccount(supabase))) {
    await supabase.auth.signOut({ scope: "local" });
    return { message: AUTH_MESSAGES.generic, values };
  }

  // The password is correct from here on. Read the real role from `profiles`
  // (never from the token, which users can edit).
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, role_chosen")
    .eq("id", data.user.id)
    .maybeSingle<{ role: string; role_chosen?: boolean }>();

  const storedRole = profile?.role;
  if (!profile || !isRole(storedRole)) {
    await supabase.auth.signOut({ scope: "local" });
    return { message: AUTH_MESSAGES.generic, values };
  }
  let role: Role = storedRole;

  // The person picked Event Creator / Guest on the page. Organizers and guests
  // can switch views, so picking the other type opens that view. If the switch
  // isn't allowed (for example a Google account that hasn't picked a type yet),
  // tell them their real type (safe now: they've proven who they are) and sign
  // them back out rather than leave them in under the wrong type.
  const switchTo = signInRoleSwitch(input.accountType, role);
  if (switchTo) {
    const { data: switched, error: switchError } = await supabase.rpc("switch_own_role", { target: switchTo });
    if (!switchError && switched === true) role = switchTo;
  }
  const mismatch = accountTypeMismatch(input.accountType, role);
  if (mismatch) {
    await supabase.auth.signOut({ scope: "local" });
    return { errors: { accountType: mismatch }, values };
  }

  const scanner = scannerReturnPath(formData.get("next"));
  if (scanner && (role === "manager" || role === "admin")) redirect(scanner);
  const invite = inviteReturnPath(formData.get("next"));
  if (invite && role === "guest") redirect(invite);
  redirect(await homePathWithProgress(supabase, data.user.id, role));
}

// --- Sign out ---------------------------------------------------------------

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  // "local" ends THIS browser's session only. The default is "global", which
  // would also sign the user out of their phone, other laptops, and so on.
  await supabase.auth.signOut({ scope: "local" });
  await clearPendingVerification();
  redirect("/sign-in");
}

// --- Continue as Guest ------------------------------------------------------

export type GuestState = { message?: string };

/**
 * "Try the demo" starts a guest trial (SCRUM-33): a throwaway organizer account
 * with sample data, deleted after 24 hours (see lib/trial). Someone already
 * signed in, including to a trial, goes to their own home instead, so a second
 * click doesn't create another trial. Anonymous Supabase sessions are never
 * treated as signed in.
 */
export async function continueAsGuest(): Promise<GuestState> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims && !isDemoVisitor(data.claims)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.claims.sub)
      .maybeSingle<{ role: string }>();
    if (profile && isRole(profile.role)) {
      redirect(await homePathWithProgress(supabase, data.claims.sub, profile.role));
    }
  }

  const result = await startTrial();
  if (!result.ok) {
    return {
      message: result.reason === "busy"
        ? "A lot of people are trying EventPlanner right now. Please try again in a few minutes."
        : "The guest trial isn't available right now. Please try again later.",
    };
  }
  redirect("/dashboard");
}
