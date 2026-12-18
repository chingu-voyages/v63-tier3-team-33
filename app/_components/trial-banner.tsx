import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { TRIAL_HOURS, isTrialClaims } from "@/lib/trial/rules";
import { TrialControls } from "./trial-controls";

export async function TrialBanner() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!isTrialClaims(data?.claims)) return null;
  return (
    <section aria-label="Guest trial" className="border-b border-amber-200 bg-amber-50 px-4 py-3 md:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm text-amber-900">
          <span className="font-semibold">You&apos;re trying EventPlanner as a guest.</span>{" "}
          The events here are samples, so change anything you like. This trial is deleted after {TRIAL_HOURS} hours.
        </p>
        <TrialControls />
      </div>
    </section>
  );
}
