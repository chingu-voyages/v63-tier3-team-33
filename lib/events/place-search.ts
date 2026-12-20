import "server-only";
import { cacheLife } from "next/cache";
import { parsePlaces, placeSearchUrl, type Place } from "./places";

class PlaceSearchError extends Error {}

// Same search, same answer: cache successful lookups for a day so repeat
// searches don't reach the free API. Failures throw, so they are not cached.
async function lookUp(query: string): Promise<Place[]> {
  "use cache";
  cacheLife("days");
  const response = await fetch(placeSearchUrl(query), {
    headers: { Accept: "application/json", "User-Agent": "EventPlanner (Chingu v63 team 33)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new PlaceSearchError(`HTTP ${response.status}`);
  return parsePlaces(await response.json());
}

/** Places matching `query`, or null when the service could not be reached. */
export async function searchPlaces(query: string): Promise<Place[] | null> {
  try {
    return await lookUp(query.toLowerCase());
  } catch (error) {
    console.error(`[places] Place search failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return null;
  }
}
