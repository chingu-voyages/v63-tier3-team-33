import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getEventSettings } from "@/lib/onboarding/data";
import { SettingsIcon } from "@/app/(auth)/_components/icons";
import { OnboardingFrame } from "../_components/onboarding-frame";
import { StepCard } from "../_components/step-card";
import { EventSettingsForm } from "./event-settings-form";
import { FieldsSkeleton } from "@/app/_components/ui/skeleton";

export const metadata: Metadata = { title: "Event settings" };

export default function EventSettingsPage() {
  return (
    <OnboardingFrame current="event-settings">

      <StepCard
        icon={<SettingsIcon className="size-6" />}
        title="Step 3: Event Settings"
        subtitle="Configure your default event preferences and settings."
      >
        <Suspense fallback={<FieldsSkeleton rows={4} />}>
          <Content />
        </Suspense>
      </StepCard>
    </OnboardingFrame>
  );
}

async function Content() {
  const user = await requireUser("manager", "admin");
  const saved = await getEventSettings(user.id);
  return <EventSettingsForm saved={saved} />;
}
