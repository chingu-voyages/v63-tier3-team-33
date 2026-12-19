import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "../_components/auth-card";
import { LockIcon } from "../_components/icons";
import { ResetSteps } from "../_components/reset-steps";
import { ResetPasswordForm } from "./reset-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <div className="w-full max-w-xl space-y-6">
      <ResetSteps current={3} />
      <AuthCard
        icon={<LockIcon className="size-6" />}
        title="Set New Password"
        subtitle="Create a new, strong password to regain access to your EventPlanner account."
      >
        <ResetPasswordForm />
        <p className="mt-6 text-center text-sm">
          <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">Request a new code</Link>
        </p>
      </AuthCard>
    </div>
  );
}
