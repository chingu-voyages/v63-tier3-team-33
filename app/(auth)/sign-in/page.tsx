import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { oauthErrorMessage } from "@/lib/auth/oauth";
import { AuthCard } from "../_components/auth-card";
import { FormAlert } from "../_components/form";
import { BrandPanel } from "../_components/brand-panel";
import { GoogleButton } from "../_components/google-button";
import { GuestButton } from "../_components/guest-button";
import { CalendarCheckIcon } from "../_components/icons";
import { SignInForm } from "./sign-in-form";
import { FieldsSkeleton } from "@/app/_components/ui/skeleton";
import { inviteReturnPath, scannerReturnPath } from "@/lib/qr/rules";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="grid w-full max-w-[1200px] items-center gap-12 lg:grid-cols-[1fr_576px]">
      <BrandPanel heading="Welcome Back!" intro="Sign in to plan events, manage attendance, and unlock powerful AI insights." />
      <div className="mx-auto w-full max-w-xl">
      <AuthCard
        icon={<CalendarCheckIcon className="size-6" strokeWidth={2.2} />}
        title="Sign In to EventPlanner"
        subtitle="Access your account as an Event Creator or Guest"
      >
        <div className="space-y-5">
          <Suspense fallback={null}>
            <SignInNotices searchParams={searchParams} />
          </Suspense>
          <Suspense fallback={<FieldsSkeleton rows={3} />}>
            <SignInOptions searchParams={searchParams} />
          </Suspense>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
            <p className="mr-auto text-xs text-slate-600"><strong className="block text-sm text-slate-900">Explore EventPlanner</strong>
              Try sample events. No account needed.</p>
            <GuestButton className="rounded-xl border border-brand-300 bg-white px-4 py-2 text-xs text-brand-700 hover:bg-brand-50" />
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to EventPlanner?{" "}
          <Link href="/sign-up" className="font-bold text-brand-600 hover:underline">
            Create an account
          </Link>
        </p>
      </AuthCard>
      </div>
    </div>
  );
}

async function SignInOptions({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { next } = await searchParams;
  const scanner = scannerReturnPath(next) || inviteReturnPath(next);
  return <><SignInForm next={scanner} /><GoogleButton next={scanner} /></>;
}

async function SignInNotices({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { oauth_error, reset, trial_expired, disabled, deleted } = await searchParams;
  return (
    <>
      <FormAlert>{oauthErrorMessage(typeof oauth_error === "string" ? oauth_error : undefined)}</FormAlert>
      {trial_expired === "1" && <FormAlert>Your guest trial has expired. Start a new demo or sign in.</FormAlert>}
      {reset === "1" && (
        <FormAlert tone="success">Your password has been reset. Sign in with your new password.</FormAlert>
      )}
      {disabled === "1" && (
        <FormAlert tone="success">Your account is disabled. Sign in again to reactivate it.</FormAlert>
      )}
      {disabled === "partial" && (
        <FormAlert>Your account is disabled, but not all sessions could be revoked. Please contact support.</FormAlert>
      )}
      {deleted === "1" && (
        <FormAlert tone="success">Your account has been deleted.</FormAlert>
      )}
    </>
  );
}
