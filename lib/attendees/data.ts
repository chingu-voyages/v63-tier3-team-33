import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Attendee, AttendeeInput } from "./rules";

export async function listAttendees(eventId: string): Promise<Attendee[]> {
  const supabase = await createClient();
  const attendees: Attendee[] = [];
  // Supabase returns at most 1,000 rows per request, so load every page.
  while (true) {
    const { data, error } = await supabase.from("attendees").select("registration_id, name, contact, source, checked_in_at")
      .eq("event_id", eventId).order("created_at").order("registration_id").range(attendees.length, attendees.length + 999);
    if (error) throw new Error(`Could not load attendees: ${error.message}`);
    attendees.push(...data);
    if (data.length < 1000) return attendees;
  }
}

export async function saveAttendee(eventId: string, input: AttendeeInput | Pick<Attendee, "checked_in_at">, id?: string): Promise<void> {
  const attendees = (await createClient()).from("attendees");
  const query = id
    ? attendees.update(input).eq("event_id", eventId).eq("registration_id", id)
    : attendees.insert({ ...input, event_id: eventId });
  const { error } = await query.select("registration_id").single();
  if (error) throw new Error(`Could not save attendee: ${error.message}`);
}
