"use server";

// Forgot password (SCRUM-11): request a code, verify it, set a new password.
//
// Supabase Auth does the security-critical work:
// - generates a single-use, time-limited code and emails it (via Brevo SMTP)
// - rate-limits requests and invalidates older codes when a new one is sent
// - hashes the new password and wipes every outstanding code once it changes
// We add validation, neutral messages, and a short "reset window".

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireTrialAccess } from "@/lib/auth/session";
import {
  consumeRecoveryGrant,
  hasRecoveryGrant,
  issueRecoveryGrant,
  recoverySession,
} from "@/lib/auth/recovery";
import {
  clearPendingVerification,
  getPendingVerification,
  setPendingVerification,
} from "@/lib/auth/pending-verification";
import {
  RESET_MESSAGES,
  AUTH_MESSAGES,
  authErrorMessage,
  hasErrors,
  normaliseEmail,
  otpErrorMessage,
  validateEmail,
  validateOtp,
  validatePasswordPair,
  type PasswordPairErrors,
} from "@/lib/auth/rules";

// --- AC1/AC2: request a code ------------------------------------------------

export type ForgotPasswordState = { error?: string; email?: string };

export async function requestPasswordReset(
  _prev: ForgotPasswordState,
  formData: FormData,
): Promise<ForgotPasswordState> {
  const email = normaliseEmail(String(formData.get("email") ?? ""));
  const invalid = validateEmail(email);
  if (invalid) return { error: invalid, email };

  const supabase = await createClient();
  // Supabase returns success even when no account has this email, so this
  // can't be used to find out who's registered. Only real accounts get a code.
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) return { error: authErrorMessage(error), email };

  await setPendingVerification(email, "recovery");
  redirect("/forgot-password/verify");
}

// --- AC3: verify the code ---------------------------------------------------

export type VerifyResetState = { error?: string };

export async function verifyResetCode(
  _prev: VerifyResetState,
  formData: FormData,
): Promise<VerifyResetState> {
  const pending = await getPendingVerification("recovery");
  if (!pending) return { error: RESET_MESSAGES.sessionMissing };

  const code = String(formData.get("code") ?? "").replace(/[\s-]/g, "");
  const invalid = validateOtp(code);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  // Supabase checks the code is correct, unexpired and unused, then deletes it
  // so it can't be used again, and signs the user in (session cookies set).
  const { data, error } = await supabase.auth.verifyOtp({
    email: pending.email,
    token: code,
    type: "recovery",
  });
  if (error) return { error: otpErrorMessage(error, pending.sentAt, Date.now()) };

  let authorized = false;
  try {
    if (data.session && data.user) {
      const { data: verified, error: claimsError } = await supabase.auth.getClaims(data.session.access_token);
      const session = recoverySession(verified?.claims);
      if (!claimsError && session && session.userId === data.user.id && session.userId === data.session.user.id) {
        authorized = await issueRecoveryGrant(session);
      }
    }
  } catch {
    console.error("[password reset] Could not create recovery authorization.");
  }
  if (!authorized) {
    console.error("[password reset] Recovery authorization was not created.");
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) console.error("[password reset] Could not sign out after failed verification.");
    } catch {
      console.error("[password reset] Could not sign out after failed verification.");
    }
    return { error: AUTH_MESSAGES.generic };
  }

  await clearPendingVerification();
  redirect("/reset-password");
}

// --- AC3: resend the code ---------------------------------------------------

export type ResendResetState = { error?: string; notice?: string; sentAt?: number };

export async function resendResetCode(): Promise<ResendResetState> {
  const pending = await getPendingVerification("recovery");
  if (!pending) return { error: RESET_MESSAGES.sessionMissing };

  const supabase = await createClient();
  // Rate-limited by Supabase (60s per address by default); a new code makes the old one invalid.
  const { error } = await supabase.auth.resetPasswordForEmail(pending.email);
  if (error) return { error: authErrorMessage(error) };

  await setPendingVerification(pending.email, "recovery");
  return { notice: RESET_MESSAGES.codeSent, sentAt: Date.now() };
}

// --- AC4/AC5: set the new password ------------------------------------------

export type ResetPasswordState = { error?: string; errors?: PasswordPairErrors };

export async function resetPassword(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  // Check the session first: no point validating a form we won't accept.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: RESET_MESSAGES.sessionMissing };
  await requireTrialAccess(supabase);
  const session = recoverySession(data.claims);
  if (!session) return { error: RESET_MESSAGES.sessionMissing };
  try {
    if (!(await hasRecoveryGrant(session))) return { error: RESET_MESSAGES.resetWindowExpired };
  } catch {
    console.error("[password reset] Could not check recovery authorization.");
    return { error: AUTH_MESSAGES.generic };
  }

  const errors = validatePasswordPair(password, confirmPassword);
  if (hasErrors(errors)) return { errors };

  try {
    if (!(await consumeRecoveryGrant(session))) return { error: RESET_MESSAGES.resetWindowExpired };
  } catch {
    console.error("[password reset] Could not consume recovery authorization.");
    return { error: AUTH_MESSAGES.generic };
  }

  // Supabase hashes the new password, invalidates the old one, and signs out
  // every OTHER session (other devices) for this user.
  let updateError;
  try {
    ({ error: updateError } = await supabase.auth.updateUser({ password }));
  } catch {
    console.error("[password reset] Could not update the password.");
    return { error: `${AUTH_MESSAGES.generic} ${RESET_MESSAGES.resetWindowExpired}` };
  }
  if (updateError) return { error: `${authErrorMessage(updateError)} ${RESET_MESSAGES.resetWindowExpired}` };

  // Security policy: end this session too, so the user proves the new
  // password works by signing in with it.
  let signedOut = false;
  try {
    const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
    signedOut = !signOutError;
  } catch {
    signedOut = false;
  }
  if (!signedOut) {
    console.error("[password reset] Could not sign out after the password change.");
    return { error: "Your password was updated, but we couldn't sign you out. Please sign out and sign in again." };
  }
  redirect("/sign-in?reset=1");
}
