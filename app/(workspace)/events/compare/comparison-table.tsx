"use client";

import Link from "next/link";
import { useState } from "react";
import { buildComparison, type ComparisonEvent } from "@/lib/comparison/rules";

export function ComparisonTable({ events }: { events: ComparisonEvent[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const comparison = buildComparison(events, selectedIds);
  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold text-primary">Select completed events</h2>
        <p className="text-sm text-primary-light">Select at least two events. Confirm an event&apos;s end time and enter its comparison data on its details page to include it here.</p>
        {events.length ? <fieldset className="space-y-3">
          <legend className="sr-only">Completed events</legend>
          {events.map((event) => <label key={event.id} className="flex items-start gap-3 rounded-xl border border-line-strong p-3 text-sm text-primary">
            <input type="checkbox" className="mt-1" checked={selectedIds.includes(event.id)} onChange={(e) => {
              const checked = e.currentTarget.checked;
              setSelectedIds((ids) => checked ? [...ids, event.id] : ids.filter((id) => id !== event.id));
            }} />
            <span className="min-w-0 break-words"><span className="font-semibold">{event.name}</span><span className="block text-primary-light">{event.date}</span></span>
          </label>)}
        </fieldset> : <p className="text-sm text-primary-light">No completed events are available yet. <Link href="/events" className="text-brand-700 underline">Go to events</Link> to add comparison data.</p>}
        {events.length > 0 && !comparison && <p role="status" className="text-sm text-primary-light">Select at least two events to compare.</p>}
      </section>
      {comparison && <section aria-labelledby="comparison-results" className="space-y-4 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
        <h2 id="comparison-results" className="text-lg font-bold text-primary">Event comparison</h2>
        <p className="text-sm text-primary-light">Attendance rate = actual attendance ÷ registrations × 100. N/A means a value is missing or registrations are zero.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-max border-collapse text-left text-sm">
            <thead><tr><th scope="col" className="border-b border-line-strong p-3">Metric</th>
              {comparison.events.map((event) => <th key={event.id} scope="col" className="max-w-64 border-b border-line-strong p-3"><Link className="break-words text-brand-700 hover:underline" href={`/events/${event.id}`}>{event.name}</Link></th>)}
            </tr></thead>
            <tbody>{comparison.rows.map((row) => <tr key={row.label}><th scope="row" className="border-b border-line p-3 font-semibold">{row.label}</th>
              {row.values.map((value, index) => <td key={comparison.events[index].id} className="border-b border-line p-3">{value}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </section>}
    </div>
  );
}
