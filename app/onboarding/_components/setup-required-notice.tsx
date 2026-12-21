import { SETUP_REQUIRED_PARAM } from "@/lib/onboarding/rules";
import { Localized } from "@/app/_components/localized";

/** Explains the detour when an organizer tried to create an event before finishing setup. */
export async function SetupRequiredNotice({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  if (params[SETUP_REQUIRED_PARAM] !== "event") return null;
  return (
    <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Localized text="Finish setting up your organisation to start creating events. Your progress is saved after each step." />
    </p>
  );
}
