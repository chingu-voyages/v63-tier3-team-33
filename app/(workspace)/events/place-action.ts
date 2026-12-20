"use server";

import { requireUser } from "@/lib/auth/session";
import { searchPlaces } from "@/lib/events/place-search";
import { cleanPlaceQuery, type Place } from "@/lib/events/places";

export type PlaceSearchResult = { ok: true; places: Place[] } | { ok: false; message: string };

/** City search for the event form (organizers) and the Events page (guests). */
export async function findPlaces(query: string): Promise<PlaceSearchResult> {
  await requireUser();
  const term = typeof query === "string" ? cleanPlaceQuery(query) : null;
  if (!term) return { ok: false, message: "Enter at least 2 characters of a city name." };
  const places = await searchPlaces(term);
  if (!places) return { ok: false, message: "City search is unavailable right now. Please try again." };
  return { ok: true, places };
}
