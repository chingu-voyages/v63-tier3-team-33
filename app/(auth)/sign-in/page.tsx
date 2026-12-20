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
import { scannerReturnPath } from "@/lib/qr/rules";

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
          <Suspense fallback={<p className="text-sm text-slate-500">Loading sign-in...</p>}>
            <SignInOptions searchParams={searchParams} />
          </Suspense>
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

async function SignInOptions({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { next } = await searchParams;
  const scanner = scannerReturnPath(next);
  return <><GoogleButton next={scanner} /><SignInForm next={scanner} /></>;
}

async function SignInNotices({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const { oauth_error, reset } = await searchParams;
  return (
    <>
      <FormAlert>{oauthErrorMessage(typeof oauth_error === "string" ? oauth_error : undefined)}</FormAlert>
      {reset === "1" && (
        <FormAlert tone="success">Your password has been reset. Sign in with your new password.</FormAlert>
      )}
    </>
  );
}
