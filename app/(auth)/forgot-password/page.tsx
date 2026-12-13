import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "../_components/auth-card";
import { LockIcon } from "../_components/icons";
import { Logo } from "../_components/logo";
import { ForgotPasswordForm } from "./request-form";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="flex justify-center"><Logo /></div>
      <AuthCard
        icon={<LockIcon className="size-6" />}
        title="Forgot password?"
        subtitle="Enter your email address and we'll send you a verification code."
      >
        <ForgotPasswordForm />
        <p className="mt-6 text-center text-sm">
          <Link href="/sign-in" className="font-semibold text-brand-600 hover:underline">Back to Sign In</Link>
        </p>
      </AuthCard>
    </div>
  );
}
