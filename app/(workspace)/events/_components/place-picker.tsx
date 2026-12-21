"use client";

import { useId, useState, useTransition } from "react";
import { Icon } from "@/app/_components/ui/icon";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import { MAX_PLACE_QUERY, PLACE_ATTRIBUTION, type Place } from "@/lib/events/places";
import { findPlaces } from "../place-action";

/**
 * Search for a city and pick one. Searches run on the button or Enter, never
 * while typing. `value` is the picked city; `onChange(null)` clears it.
 */
export function PlacePicker({ label, value, onChange, placeholder = "e.g. Lagos or Lagos, NG", invalid }: {
  label: string; value: Place | null; onChange: (place: Place | null) => void; placeholder?: string; invalid?: boolean;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function search() {
    startTransition(async () => {
      const result = await findPlaces(query).catch(() => ({ ok: false as const, message: "City search is unavailable right now. Please try again." }));
      if (!result.ok) {
        setResults(null);
        setMessage(result.message);
        return;
      }
      setResults(result.places);
      setMessage(result.places.length ? "" : `No cities match “${query.trim()}”.`);
    });
  }

  if (value) {
    return (
      <div className="flex min-h-11 flex-wrap items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/50 px-4 py-2 text-sm">
        <Icon name="events" className="size-4 shrink-0 text-brand-600" />
        <span className="min-w-0 flex-1 break-words font-semibold text-primary"><span className="sr-only">{label}: </span>{value.name}</span>
        <button type="button" onClick={() => onChange(null)} className="text-xs font-bold text-brand-700 hover:underline">Change city</button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input id={id} type="search" aria-label={label} placeholder={placeholder} maxLength={MAX_PLACE_QUERY} value={query}
          onChange={(event) => setQuery(event.target.value)} aria-invalid={invalid ? true : undefined}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); search(); } }}
          className={`${controlClass} h-11 min-w-0 flex-1 px-4`} />
        <button type="button" onClick={search} disabled={pending}
          className="shrink-0 rounded-xl border border-brand-200 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60">
          {pending ? "Searching..." : "Find city"}
        </button>
      </div>
      {message && <p role="status" className="text-xs text-slate-600">{message}</p>}
      {results && results.length > 0 && (
        <ul aria-label={`${label} results`} className="divide-y divide-line overflow-hidden rounded-xl border border-line-strong bg-white">
          {results.map((place) => (
            <li key={`${place.name}-${place.latitude}-${place.longitude}`}>
              <button type="button" onClick={() => { onChange(place); setResults(null); setQuery(""); }}
                className="w-full px-4 py-2.5 text-left text-sm text-primary hover:bg-brand-50 focus-visible:bg-brand-50 focus-visible:outline-none">
                {place.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {results && (
        <p className="text-xs text-slate-500">
          <a href={PLACE_ATTRIBUTION.href} target="_blank" rel="noopener noreferrer" className="underline">{PLACE_ATTRIBUTION.label}</a>
        </p>
      )}
    </div>
  );
}
