import "server-only";
import { createClient } from "@/lib/supabase/server";
import { sortEvents, type EventInput } from "./rules";
import { readPlace } from "./places";

export type EventRecord = {
  id: string;
  name: string;
  event_date: string;
  event_time: string;
  location: string;
  description: string | null;
  expected_attendance: number | null;
  category: string;
  place_name: string | null;
  latitude: number | null;
  longitude: number | null;
  qr_primary_color: string | null;
  qr_secondary_color: string | null;
  qr_logo_path: string | null;
};

const columns = "id, name, event_date, event_time, location, description, expected_attendance, category, place_name, latitude, longitude, qr_primary_color, qr_secondary_color, qr_logo_path";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listEvents(ownerId: string): Promise<EventRecord[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select(columns).eq("owner_id", ownerId);
  if (error) throw new Error(`Could not load events: ${error.message}`);
  return sortEvents(data, new Date().toISOString().slice(0, 10));
}

export async function getEvent(ownerId: string, id: string): Promise<EventRecord | null> {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select(columns)
    .eq("owner_id", ownerId).eq("id", id).maybeSingle<EventRecord>();
  if (error) throw new Error(`Could not load event: ${error.message}`);
  return data;
}

export async function saveEvent(ownerId: string, input: EventInput, id?: string): Promise<string | null> {
  if (id && !UUID.test(id)) return null;
  const { place, valid } = readPlace(input.placeName, input.latitude, input.longitude);
  if (!valid) return null;
  const supabase = await createClient();
  const values = {
    name: input.name,
    event_date: input.date,
    event_time: input.time,
    location: input.location,
    description: input.description || null,
    expected_attendance: input.attendance ? Number(input.attendance) : null,
    category: input.category,
    place_name: place?.name ?? null,
    latitude: place?.latitude ?? null,
    longitude: place?.longitude ?? null,
  };
  const query = id
    ? supabase.from("events").update(values).eq("id", id).eq("owner_id", ownerId)
    : supabase.from("events").insert({ ...values, owner_id: ownerId });
  const { data, error } = await query.select("id").maybeSingle<{ id: string }>();
  if (error || !data) {
    console.error(`[events] Could not save event: ${error?.message ?? "event not found"}`);
    return null;
  }
  return data.id;
}

export function eventInput(event: EventRecord): EventInput {
  return {
    name: event.name,
    date: event.event_date,
    time: event.event_time.slice(0, 5),
    location: event.location,
    description: event.description ?? "",
    attendance: event.expected_attendance?.toString() ?? "",
    category: event.category,
    placeName: event.place_name ?? "",
    latitude: event.latitude?.toString() ?? "",
    longitude: event.longitude?.toString() ?? "",
  };
}
