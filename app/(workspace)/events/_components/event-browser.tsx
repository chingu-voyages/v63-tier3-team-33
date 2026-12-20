"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/ui/icon";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import type { EventRecord } from "@/lib/events/data";
import type { Turnout } from "@/lib/events/stats";
import { EventList } from "./event-list";

export function EventBrowser({ events, turnout, today }: { events: EventRecord[]; turnout: Record<string, Turnout>; today: string }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = events.filter((event) => `${event.name}\n${event.location}`.toLowerCase().includes(term));
  if (!events.length) return <EventList events={events} turnout={turnout} today={today} fromEvents />;
  return (
    <div className="space-y-4">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute top-3.5 left-4 size-4 text-slate-400" />
        <input type="search" aria-label="Search events" placeholder="Search events by name or location..."
          value={query} onChange={(e) => setQuery(e.target.value)} className={`${controlClass} h-11 pr-4 pl-11`} />
      </div>
      {matches.length > 0 && <EventList events={matches} turnout={turnout} today={today} fromEvents />}
      <p role="status" className="text-sm text-slate-600">
        {matches.length ? `Showing ${matches.length} of ${events.length} events` : `No events match “${query.trim()}”.`}
      </p>
    </div>
  );
}
