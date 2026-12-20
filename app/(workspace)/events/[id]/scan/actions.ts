"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { ticketToken } from "@/lib/qr/rules";
import { createClient } from "@/lib/supabase/server";

export type ScanResult = { kind: "checked-in" | "already" | "invalid" | "error"; message: string };

export async function scanTicket(eventId: string, payload: string): Promise<ScanResult> {
  await requireUser("manager", "admin");
  const token = ticketToken(payload);
  if (!token) return { kind: "invalid", message: "This is not an EventPlanner ticket." };
  const supabase = await createClient();
  const attendees = supabase.from("attendees");
  const updated = await attendees.update({ checked_in_at: new Date().toISOString() })
    .eq("event_id", eventId).eq("qr_token", token).is("checked_in_at", null)
    .select("name").maybeSingle<{ name: string }>();
  if (updated.error) {
    console.error("[qr check-in]", updated.error);
    return { kind: "error", message: "Check-in failed. Please try again." };
  }
  if (updated.data) {
    revalidatePath(`/events/${eventId}`);
    return { kind: "checked-in", message: `${updated.data.name} checked in.` };
  }
  const existing = await attendees.select("name, checked_in_at")
    .eq("event_id", eventId).eq("qr_token", token)
    .maybeSingle<{ name: string; checked_in_at: string | null }>();
  if (existing.error) {
    console.error("[qr check-in]", existing.error);
    return { kind: "error", message: "Check-in failed. Please try again." };
  }
  if (existing.data?.checked_in_at) return { kind: "already", message: `${existing.data.name} is already checked in.` };
  return { kind: "invalid", message: "This ticket does not belong to this event." };
}
