"use client";

import { useActionState, useState } from "react";
import { requestPasswordReset, type ForgotPasswordState } from "../password-actions";
import { Field, FormAlert, PrimaryButton } from "../_components/form";
import { MailIcon } from "../_components/icons";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ForgotPasswordState, FormData>(requestPasswordReset, {});
  const [email, setEmail] = useState("");

  return (
    <form action={action} noValidate className="space-y-4">
      <FormAlert>{state.error}</FormAlert>
      <Field
        name="email"
        type="email"
        label="Email address"
        placeholder="you@company.com"
        autoComplete="email"
        required
        icon={<MailIcon />}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <PrimaryButton pending={pending} pendingLabel="Sending…">Send Verification Code</PrimaryButton>
    </form>
  );
}
