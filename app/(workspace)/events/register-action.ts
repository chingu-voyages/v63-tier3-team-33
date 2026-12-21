"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { registerForEvent } from "@/lib/events/guest-data";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RegisterResult = { ok: true; registrationId: string } | { ok: false; message: string };

/** A guest signs themselves up for an open event, using their name and confirmed account email. */
export async function registerForOpenEvent(eventId: string): Promise<RegisterResult> {
  await requireUser("guest");
  if (typeof eventId !== "string" || !UUID.test(eventId)) return { ok: false, message: "This event could not be found." };
  let registrationId: string | null;
  try {
    registrationId = await registerForEvent(eventId);
  } catch (error) {
    console.error("[registration]", error);
    return { ok: false, message: "We couldn't register you. Please try again." };
  }
  if (!registrationId) {
    return { ok: false, message: "Registration for this event is closed, or your email address isn't confirmed." };
  }
  revalidatePath("/dashboard");
  revalidatePath("/events");
  revalidatePath(`/events/${eventId}`);
  return { ok: true, registrationId };
}
