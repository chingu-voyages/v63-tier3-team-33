import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getOrganisation } from "@/lib/onboarding/data";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { IconBadge } from "@/app/(auth)/_components/form";
import { BuildingIcon } from "@/app/(auth)/_components/icons";
import { OnboardingSteps } from "../_components/onboarding-steps";
import { OrganisationForm } from "./organisation-form";

export const metadata: Metadata = { title: "Set up your organisation" };

export default function OrganisationSetupPage(props: PageProps<"/onboarding/organisation">) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <OnboardingSteps current="organisation" />

      <section className="rounded-3xl border border-purple-100/70 bg-white p-6 shadow-[0_20px_45px_-12px_rgb(109_40_217/0.08),0_8px_16px_-8px_rgb(0_0_0/0.03)] sm:p-10">
        <header className="mb-8 flex items-center gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
          <IconBadge>
            <BuildingIcon className="size-6" />
          </IconBadge>
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Step 1: Organisation Setup</h1>
            <p className="text-sm text-slate-500">Tell us about your organisation to get started.</p>
          </div>
        </header>

        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Content searchParams={props.searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/onboarding/organisation">, "searchParams">) {
  const user = await requireUser("manager", "admin");
  const saved = await getOrganisation(user.id);
  return (
    <div className="space-y-6">
      <VerifiedBanner searchParams={searchParams} />
      <OrganisationForm saved={saved} />
    </div>
  );
}
