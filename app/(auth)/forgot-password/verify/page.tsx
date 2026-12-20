import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPendingVerification } from "@/lib/auth/pending-verification";
import { AuthCard } from "../../_components/auth-card";
import { MailCheckIcon } from "../../_components/icons";
import { ResetSteps } from "../../_components/reset-steps";
import { VerifyResetPanel } from "./verify-reset-panel";
import { FieldsSkeleton } from "@/app/_components/ui/skeleton";

export const metadata: Metadata = { title: "Verify reset code" };

export default function VerifyResetPage() {
  return (
    <div className="w-full max-w-xl space-y-6">
      <ResetSteps current={2} />
      <AuthCard
        icon={<MailCheckIcon className="size-6" />}
        title="Check your email"
        subtitle="Enter your password reset verification code."
      >
        <Suspense fallback={<FieldsSkeleton rows={1} />}>
          <PendingReset />
        </Suspense>
      </AuthCard>
    </div>
  );
}

async function PendingReset() {
  const pending = await getPendingVerification("recovery");
  if (!pending) {
    return (
      <p className="text-center text-sm text-slate-600">
        Your reset session has expired.{" "}
        <Link href="/forgot-password" className="font-semibold text-brand-600 hover:underline">
          Request a new code
        </Link>.
      </p>
    );
  }
  return <VerifyResetPanel sentAt={pending.sentAt} />;
}
