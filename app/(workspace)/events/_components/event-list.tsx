import Link from "next/link";
import type { EventRecord } from "@/lib/events/data";
import type { Turnout } from "@/lib/events/stats";
import { Icon } from "@/app/_components/ui/icon";

export function CreateEventLink({ fromEvents = false }: { fromEvents?: boolean }) {
  return (
    <Link href={fromEvents ? "/events/new?from=events" : "/events/new"} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">
      <Icon name="plus" className="size-4" /> Create event
    </Link>
  );
}

export function EventList({ events, turnout, today, fromEvents = false }: {
  events: EventRecord[]; turnout: Record<string, Turnout>; today: string; fromEvents?: boolean;
}) {
  if (!events.length) {
    return (
      <div className="rounded-2xl border border-line-strong bg-white px-6 py-12 text-center shadow-sm">
        <div className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon name="events" /></div>
        <h3 className="mt-4 text-lg font-semibold text-primary">No events yet</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-primary-light/75">You haven&apos;t created any events. Get started by creating your first event.</p>
        <div className="mt-5"><CreateEventLink fromEvents={fromEvents} /></div>
      </div>
    );
  }
  return (
    <ul className="space-y-3">
      {events.map((event) => (
        <li key={event.id}>
          <Link href={`/events/${event.id}`} className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:flex-row sm:items-center sm:gap-8">
            <div className="min-w-0">
              <h3 className="break-words font-semibold text-primary">{event.name}
                <span className={`ml-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${event.event_date >= today ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                  {event.event_date >= today ? "Upcoming" : "Past"}</span></h3>
              <p className="mt-1 break-words text-sm text-primary-light/75">{event.event_date} · {event.event_time.slice(0, 5)} · {event.location}</p>
              {event.description && <p className="mt-2 line-clamp-2 text-sm text-primary-light/75">{event.description}</p>}
            </div>
            <dl className="flex shrink-0 gap-6 text-xs text-slate-600 sm:ml-auto sm:text-center">
              {([["Registered", turnout[event.id]?.registrations], ["Checked in", turnout[event.id]?.checkIns]] as const).map(([label, value]) =>
                <div key={label} className="flex flex-col-reverse"><dt>{label}</dt><dd className="text-base font-bold text-primary">{value?.toLocaleString("en-US") ?? "—"}</dd></div>)}
            </dl>
            <span className="shrink-0 text-sm font-semibold text-brand-700">View details →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
