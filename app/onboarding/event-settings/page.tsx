import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getEventSettings } from "@/lib/onboarding/data";
import { SettingsIcon } from "@/app/(auth)/_components/icons";
import { OnboardingFrame } from "../_components/onboarding-frame";
import { StepCard } from "../_components/step-card";
import { EventSettingsForm } from "./event-settings-form";

export const metadata: Metadata = { title: "Event settings" };

export default function EventSettingsPage() {
  return (
    <OnboardingFrame current="event-settings">

      <StepCard
        icon={<SettingsIcon className="size-6" />}
        title="Step 3: Event Settings"
        subtitle="Configure your default event preferences and settings."
      >
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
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
