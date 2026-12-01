import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getOrganisation } from "@/lib/onboarding/data";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { BuildingIcon } from "@/app/(auth)/_components/icons";
import { OnboardingSteps } from "../_components/onboarding-steps";
import { StepCard } from "../_components/step-card";
import { OrganisationForm } from "./organisation-form";

export const metadata: Metadata = { title: "Set up your organisation" };

export default function OrganisationSetupPage(props: PageProps<"/onboarding/organisation">) {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <OnboardingSteps current="organisation" />

      <StepCard
        icon={<BuildingIcon className="size-6" />}
        title="Step 1: Organisation Setup"
        subtitle="Tell us about your organisation to get started."
      >
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Content searchParams={props.searchParams} />
        </Suspense>
      </StepCard>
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
