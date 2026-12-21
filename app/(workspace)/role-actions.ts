"use server";

// Organizer / guest view switching from the avatar menu.
//
// The database function switch_own_role() is the authority: it refuses admins,
// trial accounts, disabled accounts and Google accounts that haven't picked a
// type yet. The checks here only decide what to show and where to go next.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { homePathFor, switchTargetFor } from "@/lib/auth/rules";
import { homePathWithProgress } from "@/lib/onboarding/progress";
import { createClient } from "@/lib/supabase/server";

export type SwitchRoleState = { message?: string };

export async function switchRole(_state: SwitchRoleState, formData: FormData): Promise<SwitchRoleState> {
  const user = await requireUser("manager", "guest");
  const target = switchTargetFor(user.role);
  if (!target || user.isTrial) redirect(homePathFor(user.role));

  // The menu says which view it offered. If another tab already switched, the
  // offer is stale: show the current view instead of switching back.
  if (formData.get("target") !== target) {
    revalidatePath("/", "layout");
    redirect(homePathFor(user.role));
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("switch_own_role", { target });
  if (error || data !== true) {
    if (error) console.error("[role switch] Could not switch role:", error.message);
    return { message: "We couldn't switch your view. Please try again." };
  }

  revalidatePath("/", "layout");
  // A first switch to organizer starts onboarding; afterwards it's the dashboard.
  redirect(await homePathWithProgress(supabase, user.id, target));
}
