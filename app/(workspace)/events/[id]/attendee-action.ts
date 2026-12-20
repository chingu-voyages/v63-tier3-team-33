"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { saveAttendee } from "@/lib/attendees/data";
import { readAttendeeForm, type AttendeeInput } from "@/lib/attendees/rules";

export type AttendeeState = { message?: string; values?: AttendeeInput };

export async function submitAttendee(eventId: string, id: string | undefined, form: FormData): Promise<AttendeeState> {
  await requireUser("manager", "admin");
  const { source, ...fields } = readAttendeeForm(form);
  if (!fields.name || !fields.contact) return { message: "Enter a name and contact details.", values: { ...fields, source: source ?? "" } };
  if (source === null) return { message: "Choose a source from the list.", values: { ...fields, source: "" } };
  const values = { ...fields, source };
  try {
    await saveAttendee(eventId, values, id);
  } catch (error) {
    console.error("[attendees]", error);
    return { message: "We couldn't save this attendee. Please try again.", values };
  }
  revalidatePath(`/events/${eventId}`);
  return {};
}

export async function setCheckedIn(eventId: string, id: string, checkedIn: boolean): Promise<boolean> {
  await requireUser("manager", "admin");
  try {
    await saveAttendee(eventId, { checked_in_at: checkedIn ? new Date().toISOString() : null }, id);
  } catch (error) {
    console.error("[attendees]", error);
    return false;
  }
  revalidatePath(`/events/${eventId}`);
  return true;
}
