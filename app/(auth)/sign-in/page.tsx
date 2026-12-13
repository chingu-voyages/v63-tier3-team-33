import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { oauthErrorMessage } from "@/lib/auth/oauth";
import { AuthCard } from "../_components/auth-card";
import { FormAlert } from "../_components/form";
import { GoogleButton } from "../_components/google-button";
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
