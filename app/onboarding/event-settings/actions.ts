"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { saveEventSettings } from "@/lib/onboarding/data";
import { processEventSettings, type EventSettingsState } from "@/lib/onboarding/event-settings-submit";

export type { EventSettingsState } from "@/lib/onboarding/event-settings-submit";

export async function submitEventSettings(_prev: EventSettingsState, formData: FormData): Promise<EventSettingsState> {
  const user = await requireUser("manager", "admin");

  const result = await processEventSettings(formData, (values) => saveEventSettings(user.id, values));
  if (!result.ok) return result.state;

  redirect("/dashboard?onboarded=1");
}
