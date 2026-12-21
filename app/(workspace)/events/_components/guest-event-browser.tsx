"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDownIcon } from "@/app/(auth)/_components/icons";
import { Icon } from "@/app/_components/ui/icon";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import {
  categoriesIn, DISTANCES, eventCategoryLabel, eventDistance, filterEvents, formatDistance, hasFilters, NO_FILTERS, type GuestEvent,
} from "@/lib/events/browse";
import { PLACE_ATTRIBUTION, type Place } from "@/lib/events/places";
import { PlacePicker } from "./place-picker";
import { RegisterButton } from "./register-button";

const buttonClass = "inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/50 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-50";
const selectClass = `${controlClass} h-11 appearance-none pr-10 pl-4`;

export function GuestEventBrowser({ events, ticketsByEvent, today }: {
  events: GuestEvent[]; ticketsByEvent: Record<string, string[]>; today: string;
}) {
  const [text, setText] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [km, setKm] = useState<number>(DISTANCES[0].value);
  const [category, setCategory] = useState("");
  const filters = { text, near: place ? { place, km } : null, category };

  if (!events.length) {
    return (
      <div className="rounded-2xl border border-line-strong bg-white px-6 py-12 text-center shadow-sm">
        <div className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon name="events" /></div>
        <h3 className="mt-4 text-lg font-semibold text-primary">No events to show yet</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-primary-light/75">There are no upcoming events open for registration right now. Events also appear here when an organizer adds your verified account email to their attendee list.</p>
      </div>
    );
  }
  const matches = filterEvents(events, filters);
  const types = categoriesIn(events);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-2xl border border-line-strong bg-white p-4 shadow-sm lg:grid-cols-2">
        <div className="relative lg:col-span-2">
          <Icon name="search" className="pointer-events-none absolute top-3.5 left-4 size-4 text-slate-400" />
          <input type="search" aria-label="Filter events by location text" placeholder="Filter by venue or location text..."
            value={text} onChange={(e) => setText(e.target.value)} className={`${controlClass} h-11 pr-4 pl-11`} />
        </div>
        <PlacePicker label="Near city" value={place} onChange={setPlace} placeholder="Find events near a city..." />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <select aria-label="Distance from city" value={km} disabled={!place} onChange={(e) => setKm(Number(e.target.value))}
              className={`${selectClass} disabled:bg-slate-50 disabled:text-slate-400`}>
              {DISTANCES.map((distance) => <option key={distance.value} value={distance.value}>{distance.label}</option>)}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
          </div>
          <div className="relative">
            <select aria-label="Filter events by type" value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
              <option value="">All types</option>
              {types.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-500" />
          </div>
        </div>
        {place && <p className="text-xs text-slate-600 lg:col-span-2">Online events and events without a city are hidden while searching near a city.</p>}
      </div>
      {matches.length > 0 && (
        <ul className="space-y-3">
          {matches.map((event) => <EventRow key={event.id} event={event} tickets={ticketsByEvent[event.id] ?? []} today={today} place={place} />)}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className="text-sm text-slate-600">
          {matches.length ? `Showing ${matches.length} of ${events.length} events` : "No events match your filters."}
        </p>
        {hasFilters(filters) && (
          <button type="button" onClick={() => { setText(NO_FILTERS.text); setPlace(null); setKm(DISTANCES[0].value); setCategory(NO_FILTERS.category); }} className={buttonClass}>
            <Icon name="close" className="size-3.5" /> Clear filters
          </button>
        )}
      </div>
      {events.some((event) => event.place_name) && (
        <p className="text-xs text-slate-500">
          <a href={PLACE_ATTRIBUTION.href} target="_blank" rel="noopener noreferrer" className="underline">{PLACE_ATTRIBUTION.label}</a>
        </p>
      )}
    </div>
  );
}

/** One event for a guest: status, type, where and when, and either their ticket(s) or a Register button. */
export function EventRow({ event, tickets, today, place = null }: { event: GuestEvent; tickets: string[]; today: string; place?: Place | null }) {
  const upcoming = event.event_date >= today;
  const km = place ? eventDistance(event, place) : null;
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:gap-8">
      <div className="min-w-0">
        <h3 className="break-words font-semibold text-primary">
          <Link href={`/events/${event.id}`} className="hover:text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">{event.name}</Link>
          <span className={`ml-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${upcoming ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{upcoming ? "Upcoming" : "Past"}</span>
          <span className="ml-2 inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{eventCategoryLabel(event.category)}</span>
          {event.registered && <span className="ml-2 inline-block rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">Registered</span>}
        </h3>
        <p className="mt-1 break-words text-sm text-primary-light/75">
          {event.event_date} · {event.event_time.slice(0, 5)} · {event.location}{event.place_name ? ` · ${event.place_name}` : ""}
        </p>
        <p className="mt-0.5 text-xs text-slate-600">
          {event.organiser ? `By ${event.organiser}` : ""}{event.organiser && km !== null ? " · " : ""}{km !== null ? formatDistance(km) : ""}
        </p>
        {event.description && <p className="mt-2 line-clamp-2 text-sm text-primary-light/75">{event.description}</p>}
      </div>
      <div className="flex shrink-0 flex-col gap-1.5 text-sm font-semibold text-brand-700 sm:ml-auto sm:items-end">
        {tickets.map((registrationId) => (
          <Link key={registrationId} href={`/dashboard/tickets/${registrationId}`} className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
            {tickets.length > 1 ? `View ticket ${registrationId}` : "View ticket"} →
          </Link>
        ))}
        {!event.registered && event.open_registration && <RegisterButton eventId={event.id} eventName={event.name} />}
      </div>
    </li>
  );
}
