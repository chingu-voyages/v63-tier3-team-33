import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getOrganisation } from "@/lib/onboarding/data";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { BuildingIcon } from "@/app/(auth)/_components/icons";
import { OnboardingFrame } from "../_components/onboarding-frame";
import { StepCard } from "../_components/step-card";
import { SetupRequiredNotice } from "../_components/setup-required-notice";
import { Localized } from "@/app/_components/localized";
import { getRequestLocale } from "@/lib/locale/request";
import { OrganisationForm } from "./organisation-form";
import { FieldsSkeleton } from "@/app/_components/ui/skeleton";

export const metadata: Metadata = { title: "Set up your organisation" };

export default function OrganisationSetupPage(props: PageProps<"/onboarding/organisation">) {
  return (
    <OnboardingFrame current="organisation">

      <StepCard
        icon={<BuildingIcon className="size-6" />}
        title={<Localized text="Step 1: Organisation Setup" />}
        subtitle={<Localized text="Tell us about your organisation to get started." />}
      >
        <Suspense fallback={<FieldsSkeleton rows={4} />}>
          <Content searchParams={props.searchParams} />
        </Suspense>
      </StepCard>
    </OnboardingFrame>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/onboarding/organisation">, "searchParams">) {
  const user = await requireUser("manager", "admin");
  const [saved, { spelling }] = await Promise.all([getOrganisation(user.id), getRequestLocale()]);
  return (
    <div className="space-y-6">
      <VerifiedBanner searchParams={searchParams} />
      <SetupRequiredNotice searchParams={searchParams} />
      <OrganisationForm saved={saved} spelling={spelling} />
    </div>
  );
}
