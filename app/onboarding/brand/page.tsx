import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getBranding, getOrganisation } from "@/lib/onboarding/data";
import { BRAND_NAME_MAX_LENGTH, DEFAULT_BRANDING } from "@/lib/onboarding/branding-rules";
import { ONBOARDING_STEPS } from "@/lib/onboarding/rules";
import { PaintbrushIcon } from "@/app/(auth)/_components/icons";
import { OnboardingFrame } from "../_components/onboarding-frame";
import { StepCard } from "../_components/step-card";
import { SetupRequiredNotice } from "../_components/setup-required-notice";
import { getRequestLocale } from "@/lib/locale/request";
import { BrandingForm } from "./branding-form";
import { FieldsSkeleton } from "@/app/_components/ui/skeleton";

export const metadata: Metadata = { title: "Customize your brand" };

export default function BrandCustomizationPage(props: PageProps<"/onboarding/brand">) {
  return (
    <OnboardingFrame current="brand">

      <StepCard
        icon={<PaintbrushIcon className="size-6" />}
        title="Step 2: Brand Customization"
        subtitle="Personalize your EventPlanner experience with your brand."
      >
        <Suspense fallback={<FieldsSkeleton rows={4} />}>
          <div className="space-y-6">
            <SetupRequiredNotice searchParams={props.searchParams} />
            <Content />
          </div>
        </Suspense>
      </StepCard>
    </OnboardingFrame>
  );
}

async function Content() {
  const user = await requireUser("manager", "admin");
  const [organisation, branding, { spelling }] = await Promise.all([getOrganisation(user.id), getBranding(user.id), getRequestLocale()]);
  // Step 2 comes after Step 1: with no organisation saved, send them back to Step 1.
  if (!organisation) redirect(ONBOARDING_STEPS[0].path);
  const defaults = branding ?? {
    ...DEFAULT_BRANDING,
    brandName: organisation.name.slice(0, BRAND_NAME_MAX_LENGTH),
    logoUrl: null,
  };
  return <BrandingForm defaults={defaults} spelling={spelling} />;
}
