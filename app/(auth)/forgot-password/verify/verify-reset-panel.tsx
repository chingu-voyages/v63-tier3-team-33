"use client";

import Link from "next/link";
import { useActionState } from "react";
import { OTP_EXPIRY_SECONDS, OTP_LENGTH, RESET_MESSAGES } from "@/lib/auth/rules";
import { FormAlert, PrimaryButton } from "../../_components/form";
import { ResendControl } from "../../_components/resend-control";
import { resendResetCode, verifyResetCode, type ResendResetState, type VerifyResetState } from "../../password-actions";
import { OtpInput } from "../../verify-email/otp-input";

export function VerifyResetPanel({ sentAt }: { sentAt: number }) {
  const [state, action, pending] = useActionState<VerifyResetState, FormData>(verifyResetCode, {});
  const [resend, resendAction, resending] = useActionState<ResendResetState, FormData>(resendResetCode, {});
  const lastSentAt = resend.sentAt ?? sentAt;

  return (
    <div className="space-y-6">
      <p className="text-center text-sm text-slate-600">
        {RESET_MESSAGES.codeSent} The {OTP_LENGTH}-digit code expires in {OTP_EXPIRY_SECONDS / 60} minutes.
      </p>
      <form action={action} noValidate className="space-y-6">
        <FormAlert>{state.error}</FormAlert>
        <OtpInput key={state.error} length={OTP_LENGTH} name="code" invalid={Boolean(state.error)} />
        <PrimaryButton pending={pending} pendingLabel="Verifying…">Verify Code</PrimaryButton>
      </form>
      <div className="space-y-3">
        <FormAlert>{resend.error}</FormAlert>
        <FormAlert tone="success">{resend.notice}</FormAlert>
        <form action={resendAction} className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm">
          <span className="text-slate-600">Didn&apos;t receive the email?</span>
          <ResendControl key={lastSentAt} sentAt={lastSentAt} pending={resending} />
        </form>
      </div>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">Use a different email</Link>
      </p>
    </div>
  );
}
