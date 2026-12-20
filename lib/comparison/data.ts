import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isCompleted, type ComparisonEvent, type ComparisonValues } from "./rules";
import type { EventRecord } from "@/lib/events/data";
import { listCheckIns } from "@/lib/attendees/data";
import { turnoutByEvent, type Turnout } from "@/lib/events/stats";

type Row = { event_id: unknown; ended_at: unknown; start_offset: unknown; registrations: unknown; attendance: unknown };

function parseRow(row: Row): { eventId: string; values: ComparisonValues } {
  const count = (value: unknown): value is number | null =>
    value === null || (typeof value === "number" && Number.isInteger(value) && value >= 0);
  if (typeof row.event_id !== "string" || typeof row.ended_at !== "string" ||
      !Number.isFinite(Date.parse(row.ended_at)) || typeof row.start_offset !== "string" ||
      !count(row.registrations) || !count(row.attendance)) {
    throw new Error("Could not load comparison data: invalid saved data.");
  }
  const end = new Date(row.ended_at);
  if (end.getUTCSeconds() !== 0 || end.getUTCMilliseconds() !== 0) {
    throw new Error("Could not load comparison data: invalid end time precision.");
  }
  return {
    eventId: row.event_id,
    values: {
      endedAt: end.toISOString().slice(0, 16), startOffset: row.start_offset,
      registrations: row.registrations, attendance: row.attendance,
    },
  };
}

const columns = "event_id, ended_at, start_offset, registrations, attendance";

export async function getComparison(eventId: string): Promise<ComparisonValues | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_comparison_data").select(columns)
    .eq("event_id", eventId).maybeSingle<Row>();
  if (error) throw new Error(`Could not load comparison data: ${error.message}`);
  return data ? parseRow(data).values : null;
}

export async function listCompletedComparisons(events: EventRecord[], now: Date): Promise<ComparisonEvent[]> {
  if (!events.length) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("event_comparison_data").select(columns);
  if (error) throw new Error(`Could not load comparison data: ${error.message}`);
  const saved = new Map((data as Row[]).map((row) => {
    const parsed = parseRow(row);
    return [parsed.eventId, parsed.values];
  }));
  return events.flatMap((event) => {
    const values = saved.get(event.id);
    if (!values || !isCompleted(values, event, now)) return [];
    return [{ id: event.id, name: event.name, date: event.event_date,
      registrations: values.registrations, attendance: values.attendance, target: event.expected_attendance }];
  });
}

export async function saveComparison(eventId: string, values: ComparisonValues): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("event_comparison_data").upsert({
    event_id: eventId, ended_at: `${values.endedAt}:00Z`, start_offset: values.startOffset,
    registrations: values.registrations, attendance: values.attendance,
  }, { onConflict: "event_id" });
  if (error) throw new Error(`Could not save comparison data: ${error.message}`);
}

/** Turnout for each of the organizer's events, for the dashboard and Events page. */
export async function loadTurnout(events: EventRecord[], now: Date): Promise<Record<string, Turnout>> {
  const [checkIns, entered] = await Promise.all([listCheckIns(), listCompletedComparisons(events, now)]);
  return turnoutByEvent(checkIns, entered);
}
