"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { saveEvent } from "@/lib/events/data";
import { requireOnboardingForEvents } from "@/lib/onboarding/progress";
import { readEventForm, validateEvent, type EventErrors, type EventInput } from "@/lib/events/rules";

export type EventFormState = {
  errors?: EventErrors;
  message?: string;
  values?: EventInput;
};

export async function submitEvent(id: string | null, _previous: EventFormState, form: FormData): Promise<EventFormState> {
  const user = await requireUser("manager", "admin");
  // New events need a finished onboarding; editing an existing event doesn't.
  if (!id) await requireOnboardingForEvents(user);
  const values = readEventForm(form);
  const errors = validateEvent(values);
  if (Object.keys(errors).length) return { errors, values };

  const savedId = await saveEvent(user.id, values, id ?? undefined);
  if (!savedId) return { message: "We couldn't save your event. Please try again.", values };

  revalidatePath("/dashboard");
  revalidatePath("/events");
  revalidatePath(`/events/${savedId}`);
  redirect(`/events/${savedId}?saved=${id ? "updated" : "created"}`);
}
