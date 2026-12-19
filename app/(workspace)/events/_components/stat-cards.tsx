import { Icon, type IconName } from "@/app/_components/ui/icon";
import { totalTurnout, type Turnout } from "@/lib/events/stats";

export function StatCards({ eventCount, turnout }: { eventCount: number; turnout: Record<string, Turnout> }) {
  const { registrations, checkIns, rate } = totalTurnout(turnout);
  const cards: { label: string; value: string; icon: IconName; tone: string }[] = [
    { label: "Total events", value: eventCount.toLocaleString("en-US"), icon: "events", tone: "bg-brand-100 text-brand-700" },
    { label: "Registrations", value: registrations.toLocaleString("en-US"), icon: "users", tone: "bg-sky-100 text-sky-700" },
    { label: "Checked in", value: checkIns.toLocaleString("en-US"), icon: "check", tone: "bg-emerald-100 text-emerald-700" },
    { label: "Attendance rate", value: rate === null ? "N/A" : `${rate}%`, icon: "chart", tone: "bg-amber-100 text-amber-800" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {cards.map(({ label, value, icon, tone }) => (
        <div key={label} className="rounded-2xl border border-line-strong bg-white p-4 shadow-sm sm:flex sm:items-center sm:gap-4 sm:p-5">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon name={icon} /></span>
          <div className="mt-3 flex flex-col-reverse sm:mt-0">
            <dt className="text-xs font-medium text-slate-600">{label}</dt>
            <dd className="text-2xl font-bold tracking-tight text-primary">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
