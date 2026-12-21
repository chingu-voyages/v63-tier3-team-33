import type { ReactNode } from "react";
import { CheckIcon } from "@/app/(auth)/_components/icons";
import { Localized } from "@/app/_components/localized";
import type { OnboardingStepKey } from "@/lib/onboarding/rules";
import { OnboardingSteps } from "./onboarding-steps";

const panels: Record<OnboardingStepKey, { title: string; intro: string; points: string[] }> = {
  organisation: {
    title: "Let's Get Started!", intro: "Complete a quick 3-step setup to personalize your EventPlanner experience.",
    points: ["Add your organisation", "Make it match your brand", "Choose your event defaults"],
  },
  brand: {
    title: "Make it Yours!", intro: "Customize your brand to give your events a professional and consistent look.",
    points: ["Upload your logo", "Pick your brand colors", "Preview as you go"],
  },
  "event-settings": {
    title: "Almost There!", intro: "Set the defaults you want for new events. You can change them later.",
    points: ["Choose your categories", "Set currency and timezone", "Pick your notifications"],
  },
};

/** Step progress and card, with the introduction beside them on wide screens. */
export function OnboardingFrame({ current, children }: { current: OnboardingStepKey; children: ReactNode }) {
  const { title, intro, points } = panels[current];
  return (
    <div className="mx-auto grid w-full max-w-[1216px] gap-8 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="hidden self-start rounded-3xl border border-white/80 bg-white/60 p-8 xl:block">
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">{intro}</p>
        <ul className="mt-8 space-y-4 text-sm font-medium text-slate-700">
          {points.map((point) => <li key={point} className="flex items-center gap-3">
            <span className="grid size-7 place-items-center rounded-lg bg-brand-100 text-brand-700"><CheckIcon /></span><Localized text={point} /></li>)}
        </ul>
      </aside>
      <div className="min-w-0"><OnboardingSteps current={current} />{children}</div>
    </div>
  );
}
