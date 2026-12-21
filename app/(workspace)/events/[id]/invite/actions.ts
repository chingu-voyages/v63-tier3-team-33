"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { rotateInvite } from "@/lib/events/invite";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Replaces the event's invite QR code. The database only lets the event's owner do this. */
export async function regenerateInvite(eventId: string): Promise<boolean> {
  await requireUser("manager", "admin");
  if (typeof eventId !== "string" || !UUID.test(eventId)) return false;
  try {
    if (!(await rotateInvite(eventId))) return false;
  } catch (error) {
    console.error("[invite]", error);
    return false;
  }
  revalidatePath(`/events/${eventId}/invite`);
  return true;
}
