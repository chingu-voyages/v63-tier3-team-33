import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "../_components/auth-card";
import { LockIcon } from "../_components/icons";
import { Logo } from "../_components/logo";
import { ResetPasswordForm } from "./reset-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="flex justify-center"><Logo /></div>
      <AuthCard
        icon={<LockIcon className="size-6" />}
        title="Create a new password"
        subtitle="Choose a new password for your account."
      >
        <ResetPasswordForm />
        <p className="mt-6 text-center text-sm">
          <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">Request a new code</Link>
        </p>
      </AuthCard>
    </div>
  );
}
