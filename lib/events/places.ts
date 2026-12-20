// City search for events, using the Open-Meteo Geocoding API (GeoNames data).
// The free API is for non-commercial use only and its data is CC BY 4.0, so
// every screen that shows place results links to Open-Meteo. See
// docs/event_management_setup.md before deploying commercially.

export type Place = { name: string; latitude: number; longitude: number };

export const PLACE_SEARCH_URL = "https://geocoding-api.open-meteo.com/v1/search";
export const PLACE_ATTRIBUTION = { href: "https://open-meteo.com/", label: "Location data by Open-Meteo.com (GeoNames)" } as const;
export const MAX_PLACE_QUERY = 100;
export const MAX_PLACE_NAME = 200;

/** Trims the search and returns null when it is too short or too long to send. */
export function cleanPlaceQuery(query: string): string | null {
  const term = query.trim().replace(/\s+/g, " ");
  return term.length >= 2 && term.length <= MAX_PLACE_QUERY ? term : null;
}

export function placeSearchUrl(query: string): string {
  const params = new URLSearchParams({ name: query, count: "8", language: "en", format: "json" });
  return `${PLACE_SEARCH_URL}?${params}`;
}

const isCoordinate = (value: unknown, limit: number): value is number =>
  typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;

/** "Lagos, Lagos, Nigeria": the city, its region and country, without repeats or blanks. */
function placeLabel(row: Record<string, unknown>): string | null {
  const parts = [row.name, row.admin1, row.country]
    .filter((part): part is string => typeof part === "string" && part.trim() !== "")
    .map((part) => part.trim());
  if (typeof row.name !== "string" || !row.name.trim()) return null;
  const label = parts.filter((part, index) => index === 0 || part !== parts[index - 1]).join(", ");
  return label.length <= MAX_PLACE_NAME ? label : null;
}

/** The valid places in an Open-Meteo response; anything malformed is dropped. */
export function parsePlaces(body: unknown): Place[] {
  if (!body || typeof body !== "object") return [];
  const results = (body as Record<string, unknown>).results;
  if (!Array.isArray(results)) return [];
  const places: Place[] = [];
  for (const item of results) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const name = placeLabel(row);
    if (!name || !isCoordinate(row.latitude, 90) || !isCoordinate(row.longitude, 180)) continue;
    if (!places.some((place) => place.name === name)) places.push({ name, latitude: row.latitude, longitude: row.longitude });
  }
  return places;
}

/**
 * Reads the city an organizer picked on the event form. All three fields are
 * empty for "no city"; otherwise they must describe a real point.
 */
export function readPlace(name: string, latitude: string, longitude: string): { place: Place | null; valid: boolean } {
  if (!name && !latitude && !longitude) return { place: null, valid: true };
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!name || name.length > MAX_PLACE_NAME || !latitude.trim() || !longitude.trim()
      || !isCoordinate(lat, 90) || !isCoordinate(lon, 180)) {
    return { place: null, valid: false };
  }
  return { place: { name, latitude: lat, longitude: lon }, valid: true };
}
