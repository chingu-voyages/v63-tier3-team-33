import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Attendee, AttendeeInput } from "./rules";

export async function listAttendees(eventId: string): Promise<Attendee[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("attendees").select("registration_id, name, contact, source")
    .eq("event_id", eventId).order("created_at");
  if (error) throw new Error(`Could not load attendees: ${error.message}`);
  return data;
}

export async function saveAttendee(eventId: string, input: AttendeeInput, id?: string): Promise<void> {
  const attendees = (await createClient()).from("attendees");
  const query = id
    ? attendees.update(input).eq("event_id", eventId).eq("registration_id", id)
    : attendees.insert({ ...input, event_id: eventId });
  const { error } = await query.select("registration_id").single();
  if (error) throw new Error(`Could not save attendee: ${error.message}`);
}
