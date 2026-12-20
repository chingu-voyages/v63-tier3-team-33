import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { oauthErrorMessage } from "@/lib/auth/oauth";
import { AuthCard } from "../_components/auth-card";
import { FormAlert } from "../_components/form";
import { GoogleButton } from "../_components/google-button";
import { GuestButton } from "../_components/guest-button";
import { LogInIcon } from "../_components/icons";
import { Logo } from "../_components/logo";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="flex justify-center">
        <Logo />
      </div>
      <AuthCard
        icon={<LogInIcon className="size-6" strokeWidth={2.2} />}
        title="Welcome back"
        subtitle="Sign in to manage or join your events"
      >
        <div className="space-y-5">
          <Suspense fallback={null}>
            <SignInNotices searchParams={searchParams} />
          </Suspense>
          <GoogleButton />
          <SignInForm />
          <div className="space-y-2 border-t border-slate-200 pt-5 text-center">
            <GuestButton fullWidth className="h-12 rounded-xl border border-brand-200 bg-brand-50 px-4 text-sm text-brand-700 hover:bg-brand-100" />
            <p className="text-xs text-slate-500">Explore with sample events. No account needed.</p>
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
  );
}

async function SignInNotices({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { oauth_error, reset, disabled, deleted } = await searchParams;
  return (
    <>
      <FormAlert>{oauthErrorMessage(typeof oauth_error === "string" ? oauth_error : undefined)}</FormAlert>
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
