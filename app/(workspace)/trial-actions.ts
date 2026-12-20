"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { endTrial, resetTrial } from "@/lib/trial/accounts";

export type TrialState = { message?: string };

export async function resetTrialData(): Promise<TrialState> {
  const user = await requireUser("manager");
  if (!user.isTrial) redirect("/dashboard");
  let reset = false;
  try {
    reset = await resetTrial(user.id);
  } catch (error) {
    console.error("[trial] Could not reset sample data.", error);
  }
  if (!reset) return { message: "We couldn't reset the sample data. Please try again." };
  revalidatePath("/", "layout");
  // The page they were on may have been one of their own events, which is now gone.
  redirect("/dashboard");
}

export async function endTrialSession(): Promise<TrialState> {
  const user = await requireUser("manager");
  if (!user.isTrial) redirect("/dashboard");
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  try {
    // If this fails, the account is still deleted when it expires.
    if (!(await endTrial(user.id))) console.error("[trial] Could not delete the trial account.");
  } catch (error) {
    console.error("[trial] Could not delete the trial account.", error);
  }
  redirect("/");
}
