import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Attendee, AttendeeInput } from "./rules";

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

// Supabase returns at most 1,000 rows per request, so load every page.
async function loadAll<T>(loadPage: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const { data, error } = await loadPage(rows.length, rows.length + 999);
    if (error || !data) throw new Error(`Could not load attendees: ${error?.message ?? "no data returned"}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export async function listAttendees(eventId: string): Promise<Attendee[]> {
  const supabase = await createClient();
  return loadAll<Attendee>((from, to) => supabase.from("attendees").select("registration_id, name, contact, source, checked_in_at")
    .eq("event_id", eventId).order("created_at").order("registration_id").range(from, to));
}

/** Row-level security limits this to attendees of the organizer's own events. */
export async function listCheckIns(): Promise<{ event_id: string; checked_in_at: string | null }[]> {
  const supabase = await createClient();
  return loadAll((from, to) => supabase.from("attendees").select("event_id, checked_in_at").order("registration_id").range(from, to));
}

export async function saveAttendee(eventId: string, input: AttendeeInput | Pick<Attendee, "checked_in_at">, id?: string): Promise<void> {
  const attendees = (await createClient()).from("attendees");
  const query = id
    ? attendees.update(input).eq("event_id", eventId).eq("registration_id", id)
    : attendees.insert({ ...input, event_id: eventId });
  const { error } = await query.select("registration_id").single();
  if (error) throw new Error(`Could not save attendee: ${error.message}`);
}
