import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isGuestEvent, type GuestEvent } from "./browse";
import { sortEvents } from "./rules";

/**
 * The events a guest can see: the ones they are registered for (their
 * confirmed account email is on the attendee list, any date) plus upcoming
 * events of organizers with open registration. Guests cannot read the events
 * table; the database function applies those rules.
 */
export async function listGuestEvents(): Promise<GuestEvent[]> {
  const supabase = await createClient();
  const events: GuestEvent[] = [];
  while (true) {
    const { data, error } = await supabase.rpc("guest_events").range(events.length, events.length + 999);
    if (error) throw new Error(`Could not load your events: ${error.message}`);
    const rows: unknown = data;
    if (!Array.isArray(rows) || !rows.every(isGuestEvent)) throw new Error("Received invalid event data.");
    events.push(...rows);
    if (rows.length < 1000) break;
  }
  return sortEvents(events, new Date().toISOString().slice(0, 10));
}

/** Registers the signed-in guest for an open event. Returns the registration ID, or null if not allowed. */
export async function registerForEvent(eventId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_for_event", { target_event: eventId });
  if (error) throw new Error(`Could not register: ${error.message}`);
  return typeof data === "string" && data ? data : null;
}
