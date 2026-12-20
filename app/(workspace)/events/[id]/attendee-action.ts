"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { saveAttendee } from "@/lib/attendees/data";
import { readAttendeeForm, type AttendeeInput } from "@/lib/attendees/rules";

export type AttendeeState = { message?: string; values?: AttendeeInput };

export async function submitAttendee(eventId: string, id: string | undefined, form: FormData): Promise<AttendeeState> {
  await requireUser("manager", "admin");
  const values = readAttendeeForm(form);
  if (!values.name || !values.contact) return { message: "Enter a name and contact details.", values };
  try {
    await saveAttendee(eventId, values, id);
  } catch (error) {
    console.error("[attendees]", error);
    return { message: "We couldn't save this attendee. Please try again.", values };
  }
  revalidatePath(`/events/${eventId}`);
  return {};
}
