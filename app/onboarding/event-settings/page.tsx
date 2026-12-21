import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getEventSettings } from "@/lib/onboarding/data";
import { readOnboardingProgress } from "@/lib/onboarding/event-settings-data";
import { nextOnboardingPath } from "@/lib/onboarding/rules";
import { createClient } from "@/lib/supabase/server";
import { SettingsIcon } from "@/app/(auth)/_components/icons";
import { OnboardingFrame } from "../_components/onboarding-frame";
import { StepCard } from "../_components/step-card";
import { SetupRequiredNotice } from "../_components/setup-required-notice";
import { getRequestLocale } from "@/lib/locale/request";
import { EventSettingsForm } from "./event-settings-form";
import { FieldsSkeleton } from "@/app/_components/ui/skeleton";

export const metadata: Metadata = { title: "Event settings" };

export default function EventSettingsPage(props: PageProps<"/onboarding/event-settings">) {
  return (
    <OnboardingFrame current="event-settings">

      <StepCard
        icon={<SettingsIcon className="size-6" />}
        title="Step 3: Event Settings"
        subtitle="Configure your default event preferences and settings."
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
  const progress = await readOnboardingProgress(await createClient(), user.id);
  if (!progress.organisationSaved || !progress.brandingSaved) redirect(nextOnboardingPath(progress));
  const [saved, { locale }] = await Promise.all([getEventSettings(user.id), getRequestLocale()]);
  return <EventSettingsForm saved={saved} locale={locale} />;
}
