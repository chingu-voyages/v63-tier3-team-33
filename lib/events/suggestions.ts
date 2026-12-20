import { validateEvent, type EventInput } from "./rules.ts";

export const SUGGESTION_FIELDS = ["name", "date", "time", "location", "description", "attendance"] as const;
export const MAX_EVENT_BRIEF = 2000;

export type SuggestionResult =
  | { ok: true; suggestions: EventInput }
  | { ok: false; message: string };

export function isEventSuggestion(value: unknown): value is EventInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(value));
  if (!SUGGESTION_FIELDS.every((field) => typeof record[field] === "string")) return false;
  const input: EventInput = {
    name: String(record.name).trim(), date: String(record.date).trim(),
    time: String(record.time).trim(), location: String(record.location).trim(),
    description: String(record.description).trim(), attendance: String(record.attendance).trim(),
  };
  if (!SUGGESTION_FIELDS.some((field) => input[field])) return false;
  const errors = validateEvent(input);
  return SUGGESTION_FIELDS.every((field) => !input[field] || !errors[field]);
}

export function createSuggestionCache() {
  const cache = new Map<string, EventInput>();
  return async (brief: string, generate: () => Promise<SuggestionResult>): Promise<SuggestionResult> => {
    const key = brief.trim();
    const existing = cache.get(key);
    if (existing) return { ok: true, suggestions: existing };
    const result = await generate();
    if (result.ok) {
      if (cache.size >= 20) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(key, result.suggestions);
    }
    return result;
  };
}
