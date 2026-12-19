import type { EventRecord } from "@/lib/events/data";
import type { Turnout } from "@/lib/events/stats";

/** The five events with the most registrations; the dark part of each bar is check-ins. */
export function PerformanceCard({ events, turnout }: { events: EventRecord[]; turnout: Record<string, Turnout> }) {
  const rows = events.map(({ id, name }) => ({ id, name, registrations: turnout[id]?.registrations ?? 0, checkIns: turnout[id]?.checkIns ?? 0 }))
    .filter(({ registrations }) => registrations > 0).sort((a, b) => b.registrations - a.registrations).slice(0, 5);
  return (
    <section aria-labelledby="performance" className="rounded-2xl border border-line-strong bg-white p-5 shadow-sm lg:col-span-2">
      <h3 id="performance" className="font-bold text-primary">Event performance</h3>
      <p className="mt-1 text-xs text-slate-600">{rows.length ? "Bar length shows registrations; the dark part shows check-ins." : "Add attendees to an event to compare turnout here."}</p>
      <ul className="mt-4 space-y-4 text-xs">
        {rows.map(({ id, name, registrations, checkIns }) => <li key={id}>
          <div className="flex justify-between gap-3"><span className="min-w-0 truncate font-semibold text-primary">{name}</span>
            <span className="shrink-0 text-slate-600">{checkIns.toLocaleString("en-US")} of {registrations.toLocaleString("en-US")} checked in</span></div>
          <div aria-hidden="true" className="mt-2 h-2.5 overflow-hidden rounded-r bg-brand-300" style={{ width: `${(registrations / rows[0].registrations) * 100}%` }}>
            <div className="h-full rounded-r bg-brand-600" style={{ width: `${Math.min(100, (checkIns / registrations) * 100)}%` }} /></div>
        </li>)}
      </ul>
    </section>
  );
}
