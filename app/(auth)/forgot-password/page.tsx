import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "../_components/auth-card";
import { LockIcon } from "../_components/icons";
import { ResetSteps } from "../_components/reset-steps";
import { ForgotPasswordForm } from "./request-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="w-full max-w-xl space-y-6">
      <ResetSteps current={1} />
      <AuthCard
        icon={<LockIcon className="size-6" />}
        title="Forgot Your Password?"
        subtitle="No worries! Enter your email address and we'll send you a 6-digit code to reset your password."
      >
        <ForgotPasswordForm />
        <p className="mt-6 rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-slate-600">
          <strong className="block text-slate-900">Need help?</strong>
          Check your spam folder if the email doesn&apos;t arrive within 2 minutes.
        </p>
        <p className="mt-6 text-center text-sm">
          <Link href="/sign-in" className="font-semibold text-brand-600 hover:underline">Back to Sign In</Link>
        </p>
      </AuthCard>
    </div>
  );
}
