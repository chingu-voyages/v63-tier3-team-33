import { CheckIcon } from "@/app/(auth)/_components/icons";
import { Localized } from "@/app/_components/localized";
import { ONBOARDING_STEPS, type OnboardingStepKey } from "@/lib/onboarding/rules";

export function OnboardingSteps({ current }: { current: OnboardingStepKey }) {
  const currentIndex = ONBOARDING_STEPS.findIndex((step) => step.key === current);

  return (
    <nav aria-label="Onboarding progress" className="px-12 pb-9 sm:px-16">
      <ol className="flex items-center">
        {ONBOARDING_STEPS.map((step, index) => {
          const isCurrent = index === currentIndex;
          const isDone = index < currentIndex;
          const isLast = index === ONBOARDING_STEPS.length - 1;

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex items-center ${isLast ? "" : "flex-1"}`}
            >
              <span className="relative">
                <span
                  className={`flex size-9 items-center justify-center rounded-full text-sm font-semibold ${
                    isCurrent
                      ? "bg-brand-600 text-white ring-4 ring-brand-100"
                      : isDone
                        ? "bg-brand-600 text-white"
                        : "border-2 border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  {isDone ? <CheckIcon className="size-4" strokeWidth={3} /> : index + 1}
                </span>
                {/* Only the current label fits on small screens. */}
                <span
                  className={`absolute top-full left-1/2 mt-2 -translate-x-1/2 text-sm whitespace-nowrap ${
                    isCurrent ? "font-semibold text-brand-700" : "text-slate-500"
                  }`}
                >
                  <span className={isCurrent ? undefined : "max-sm:sr-only"}>
                    <Localized text={step.label} />
                    {isDone && <span className="sr-only"> (completed)</span>}
                  </span>
                </span>
              </span>
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`mx-2 h-0.5 flex-1 rounded-full ${
                    isDone
                      ? "bg-brand-600"
                      : isCurrent
                        ? "bg-linear-to-r from-brand-600 to-brand-200"
                        : "bg-slate-200"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
