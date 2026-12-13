import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth/oauth";
import { isRole } from "@/lib/auth/rules";
import { homePathWithProgress } from "@/lib/onboarding/progress";
import { AuthCard } from "../_components/auth-card";
import { UsersIcon } from "../_components/icons";
import { Logo } from "../_components/logo";
import { signOut } from "../sign-in-actions";
import { AccountTypeForm } from "./account-type-form";

export const metadata: Metadata = { title: "Choose your account type" };

export default function ChooseAccountTypePage({ searchParams }: PageProps<"/choose-account-type">) {
  return (
    <div className="w-full max-w-xl space-y-6">
      <div className="flex justify-center"><Logo /></div>
      <AuthCard
        icon={<UsersIcon className="size-6" />}
        title="Choose your account type"
        subtitle="Choose how you plan to use EventPlanner to finish setting up your account."
      >
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </AuthCard>
    </div>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/choose-account-type">, "searchParams">) {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/sign-in");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, role_chosen")
    .eq("id", data.claims.sub)
    .maybeSingle<{ role: string; role_chosen: boolean }>();
  if (error || !profile || !isRole(profile.role)) redirect("/sign-in?oauth_error=accountBlocked");

  const { next } = await searchParams;
  const target = safeNextPath(typeof next === "string" ? next : null, "");
  if (profile.role_chosen) redirect(target || (await homePathWithProgress(supabase, data.claims.sub, profile.role)));

  return (
    <div className="space-y-5">
      <AccountTypeForm next={target} />
      <form action={signOut} className="text-center">
        <button type="submit" className="text-sm font-semibold text-brand-600 hover:underline">
          Sign out
        </button>
      </form>
    </div>
  );
}
