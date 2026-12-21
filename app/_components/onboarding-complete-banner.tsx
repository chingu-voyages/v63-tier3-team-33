import { Localized } from "./localized";

/** Welcome message after the last onboarding step (SCRUM-15 AC10), which redirects with `?onboarded=1`. */
export async function OnboardingCompleteBanner({
  searchParams,
}: {
  searchParams: Promise<{ onboarded?: string | string[] }>;
}) {
  const { onboarded } = await searchParams;
  if (onboarded !== "1") return null;
  return (
    <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
      <Localized text="You're all set! Your organisation is ready to start creating events." />
    </p>
  );
}
