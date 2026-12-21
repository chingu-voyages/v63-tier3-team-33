import { isCategory } from "../onboarding/event-settings-rules.ts";
import { readPlace } from "./places.ts";

/** The details an organizer or the AI can fill in. The event type and city are chosen by the organizer only. */
export type EventDetails = {
  name: string;
  date: string;
  time: string;
  location: string;
  description: string;
  attendance: string;
};

/** `placeName`, `latitude` and `longitude` are the city picked from the place search; all empty for none. */
export type EventInput = EventDetails & { category: string; placeName: string; latitude: string; longitude: string };

export type EventErrors = Partial<Record<keyof EventInput, string>>;

/** Events without a chosen type are "other", matching the database default. */
export const DEFAULT_CATEGORY = "other";

/** Fields the AI never fills in. */
export const ORGANIZER_ONLY = { category: DEFAULT_CATEGORY, placeName: "", latitude: "", longitude: "" } as const;

export const EMPTY_EVENT: EventInput = {
  name: "", date: "", time: "", location: "", description: "", attendance: "", ...ORGANIZER_ONLY,
};

export function readEventForm(form: FormData): EventInput {
  const field = (name: keyof EventInput) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    name: field("name"), date: field("date"), time: field("time"),
    location: field("location"), description: field("description"), attendance: field("attendance"),
    category: field("category"), placeName: field("placeName"), latitude: field("latitude"), longitude: field("longitude"),
  };
}

export function validateEvent(input: EventInput): EventErrors {
  const errors: EventErrors = {};
  if (!input.name || input.name.length > 150) errors.name = "Enter an event name of up to 150 characters.";
  if (!input.location || input.location.length > 250) errors.location = "Enter a location of up to 250 characters.";
  if (!isCategory(input.category)) errors.category = "Select an event type.";
  if (!readPlace(input.placeName, input.latitude, input.longitude).valid) {
    errors.placeName = "Choose the city from the search results, or leave it empty.";
  }
  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? new Date(`${input.date}T00:00:00Z`) : null;
  if (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input.date || input.date.startsWith("0000")) {
    errors.date = "Enter a valid date.";
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) errors.time = "Enter a valid time.";
  if (input.description.length > 5000) errors.description = "Enter a description of up to 5,000 characters.";
  if (input.attendance && (!/^\d+$/.test(input.attendance) || Number(input.attendance) > 2147483647)) {
    errors.attendance = "Enter a whole number between 0 and 2,147,483,647.";
  }
  return errors;
}

export function sortEvents<T extends { event_date: string; event_time: string }>(events: T[], today: string): T[] {
  return [...events].sort((a, b) => {
    const aUpcoming = a.event_date >= today;
    const bUpcoming = b.event_date >= today;
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
    return `${a.event_date}T${a.event_time}`.localeCompare(`${b.event_date}T${b.event_time}`);
  });
}
