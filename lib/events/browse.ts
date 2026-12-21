import { EVENT_CATEGORIES } from "../onboarding/event-settings-rules.ts";
import type { Place } from "./places.ts";

/** An event a guest can see: one they are registered for, or an open one they can join (a row of `guest_events()`). */
export type GuestEvent = {
  id: string;
  name: string;
  event_date: string;
  event_time: string;
  location: string;
  description: string | null;
  category: string;
  place_name: string | null;
  latitude: number | null;
  longitude: number | null;
  organiser: string;
  registered: boolean;
  open_registration: boolean;
};

/** Search radius choices, in kilometres. 0 means "in this city only" (within 25 km). */
export const DISTANCES = [
  { value: 0, label: "In this city" },
  { value: 50, label: "Within 50 km" },
  { value: 100, label: "Within 100 km" },
  { value: 250, label: "Within 250 km" },
  { value: 500, label: "Within 500 km" },
] as const;
const CITY_RADIUS_KM = 25;

export type EventFilters = {
  /** Free text matched against the location the organizer typed and the event's city. */
  text: string;
  /** A city picked from the place search, with the search radius in kilometres. */
  near: { place: Place; km: number } | null;
  category: string;
};

export const NO_FILTERS: EventFilters = { text: "", near: null, category: "" };

const isText = (value: unknown) => typeof value === "string";
const isCoordinate = (value: unknown, limit: number) =>
  value === null || (typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit);

export function isGuestEvent(value: unknown): value is GuestEvent {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  const located = row.place_name === null ? row.latitude === null && row.longitude === null
    : isText(row.place_name) && row.latitude !== null && row.longitude !== null;
  return ["id", "name", "event_date", "event_time", "location", "category", "organiser"].every((key) => isText(row[key]))
    && (row.description === null || isText(row.description))
    && isCoordinate(row.latitude, 90) && isCoordinate(row.longitude, 180) && located
    && typeof row.registered === "boolean" && typeof row.open_registration === "boolean";
}

export function eventCategoryLabel(value: string): string {
  return EVENT_CATEGORIES.find((category) => category.value === value)?.label ?? "Other";
}

/** The event types present in `events`, in the order organizers see them. */
export function categoriesIn(events: { category: string }[]): { value: string; label: string }[] {
  const present = new Set(events.map((event) => event.category));
  return EVENT_CATEGORIES.filter((category) => present.has(category.value));
}

export function hasFilters({ text, near, category }: EventFilters): boolean {
  return text.trim() !== "" || near !== null || category !== "";
}

/** Great-circle distance in kilometres (haversine, mean Earth radius). */
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

type Filterable = { location: string; category: string; place_name: string | null; latitude: number | null; longitude: number | null };

/** Kilometres from the chosen city, or null when the event has no city. */
export function eventDistance(event: Filterable, place: Place): number | null {
  return event.latitude === null || event.longitude === null ? null
    : distanceKm(place, { latitude: event.latitude, longitude: event.longitude });
}

/**
 * Text matches the typed location or the event's city, ignoring case and
 * surrounding spaces. A city search keeps events within the radius (events
 * without a city never match) and orders them nearest first.
 */
export function filterEvents<T extends Filterable>(events: T[], { text, near, category }: EventFilters): T[] {
  const term = text.trim().toLowerCase();
  const matches = events.filter((event) =>
    (!term || `${event.location}\n${event.place_name ?? ""}`.toLowerCase().includes(term))
    && (!category || event.category === category));
  if (!near) return matches;
  const radius = near.km || CITY_RADIUS_KM;
  return matches
    .map((event) => ({ event, km: eventDistance(event, near.place) }))
    .filter((item): item is { event: T; km: number } => item.km !== null && item.km <= radius)
    .sort((a, b) => a.km - b.km)
    .map((item) => item.event);
}

export function formatDistance(km: number): string {
  return km < 1 ? "Under 1 km away" : `${Math.round(km).toLocaleString("en-US")} km away`;
}
