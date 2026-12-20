import { Icon } from "@/app/_components/ui/icon";
import { turnoutBySource, type Attendee } from "@/lib/attendees/rules";

const rate = (checkIns: number, registrations: number) => `${Math.round((checkIns / registrations) * 100)}%`;

export function SourceTurnout({ attendees }: { attendees: Attendee[] }) {
  const sources = turnoutBySource(attendees);
  const checkIns = attendees.filter((attendee) => attendee.checked_in_at).length;
  return (
    <section aria-label="Turnout by source" className="overflow-hidden rounded-2xl border border-line-strong bg-white shadow-sm">
      <div className="flex items-center gap-2.5 p-5">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700"><Icon name="chart" className="size-4" /></span>
        <div><h2 className="font-bold text-primary">Turnout by source</h2>
          <p className="text-xs text-slate-500">{sources.length ? "Bar length shows registrations; the dark part shows check-ins." : "Add attendees to see which sources bring people in."}</p></div>
      </div>
      {sources.length > 0 && <div tabIndex={0} role="group" aria-label="Turnout table" className="overflow-x-auto"><table className="w-full text-left text-xs text-slate-600 tabular-nums">
        <thead className="border-y border-line bg-slate-50/60 text-[11px] tracking-wide text-slate-500 uppercase">
          <tr>{["Source", "Registrations", "Check-ins", "Check-in rate"].map((name) => <th key={name} scope="col" className="px-5 py-4 whitespace-nowrap">{name}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">
          {sources.map((source) => <tr key={source.name}>
            <th scope="row" className="w-1/2 min-w-40 px-5 py-3.5 text-primary [overflow-wrap:anywhere]">{source.name}
              <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-r bg-brand-300" style={{ width: rate(source.registrations, sources[0].registrations) }}>
                <div className="h-full rounded-r bg-brand-600" style={{ width: rate(source.checkIns, source.registrations) }} /></div></th>
            <td className="px-5 py-3.5">{source.registrations.toLocaleString("en-US")}</td>
            <td className="px-5 py-3.5">{source.checkIns.toLocaleString("en-US")}</td>
            <td className="px-5 py-3.5 font-bold text-primary">{rate(source.checkIns, source.registrations)}</td>
          </tr>)}
        </tbody>
        <tfoot className="border-t border-line-strong font-bold text-primary"><tr>
          <th scope="row" className="px-5 py-3.5">Total</th>
          {[attendees.length.toLocaleString("en-US"), checkIns.toLocaleString("en-US"), rate(checkIns, attendees.length)].map((value, i) => <td key={i} className="px-5 py-3.5">{value}</td>)}
        </tr></tfoot>
      </table></div>}
    </section>
  );
}
