import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { getEventSettings } from "@/lib/onboarding/data";
import { SettingsIcon } from "@/app/(auth)/_components/icons";
import { OnboardingSteps } from "../_components/onboarding-steps";
import { StepCard } from "../_components/step-card";
import { EventSettingsForm } from "./event-settings-form";

export const metadata: Metadata = { title: "Event settings" };

export default function EventSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <OnboardingSteps current="event-settings" />

      <StepCard
        icon={<SettingsIcon className="size-6" />}
        title="Step 3: Event Settings"
        subtitle="Configure your default event preferences and settings."
      >
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Content />
        </Suspense>
      </StepCard>
    </div>
  );
}

async function Content() {
  const user = await requireUser("manager", "admin");
  const saved = await getEventSettings(user.id);
  return <EventSettingsForm saved={saved} />;
}
