"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { hasErrors } from "@/lib/auth/rules";
import { saveEventSettings } from "@/lib/onboarding/data";
import {
  EVENT_SETTINGS_MESSAGES,
  readEventSettingsForm,
  validateEventSettings,
  type EventSettingsErrors,
  type EventSettingsInput,
} from "@/lib/onboarding/event-settings-rules";

export type EventSettingsState = {
  errors?: EventSettingsErrors;
  message?: string;
  values?: EventSettingsInput;
};

export async function submitEventSettings(_prev: EventSettingsState, formData: FormData): Promise<EventSettingsState> {
  const user = await requireUser("manager", "admin");

  const values = readEventSettingsForm(formData);
  const errors = validateEventSettings(values);
  if (hasErrors(errors)) return { errors, values };

  const saved = await saveEventSettings(user.id, values);
  if (!saved.ok) return { message: EVENT_SETTINGS_MESSAGES.saveFailed, values };

  redirect("/dashboard?onboarded=1");
}
