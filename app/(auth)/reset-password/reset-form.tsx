"use client";

import { useActionState } from "react";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/rules";
import { FormAlert, PrimaryButton } from "../_components/form";
import { PasswordField } from "../_components/password-field";
import { resetPassword, type ResetPasswordState } from "../password-actions";

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState<ResetPasswordState, FormData>(resetPassword, {});

  return (
    <form action={action} className="space-y-4">
      <FormAlert>{state.error}</FormAlert>
      <PasswordField
        name="password"
        label="New password"
        placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
        autoComplete="new-password"
        error={state.errors?.password}
        showStrength
      />
      <PasswordField
        name="confirmPassword"
        label="Confirm new password"
        placeholder="Re-enter your new password"
        autoComplete="new-password"
        error={state.errors?.confirmPassword}
      />
      <PrimaryButton pending={pending} pendingLabel="Resetting…">Reset Password</PrimaryButton>
    </form>
  );
}
