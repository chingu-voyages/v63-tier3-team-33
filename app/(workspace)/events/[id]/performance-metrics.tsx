import { calculatePerformance } from "@/lib/analysis/performance";
import type { AnalysisMetrics } from "@/lib/analysis/rules";

const number = (value?: number) => value?.toLocaleString("en-US");
const percent = (value?: number) => value === undefined ? undefined : `${number(value)}%`;

function Ring({ value }: { value: number }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className="size-12 shrink-0 -rotate-90 fill-none" strokeWidth="4">
      <circle cx="18" cy="18" r="16" className="stroke-brand-100" />
      <circle cx="18" cy="18" r="16" pathLength="100" strokeDasharray={`${Math.min(value, 100)} 100`} className="stroke-brand-600" />
    </svg>
  );
}

export function PerformanceMetrics({ metrics }: { metrics: AnalysisMetrics }) {
  const result = calculatePerformance(metrics);
  const { attendanceRatePercent: rate, attendanceVersusExpected: gap } = result;
  const money = (value?: number) => value === undefined || !metrics.currency ? undefined :
    new Intl.NumberFormat("en-US", { style: "currency", currency: metrics.currency, maximumFractionDigits: 2 }).format(value);
  const tiles = [
    { label: "Total attendance", value: number(metrics.attendance), note: "People who attended" },
    { label: "Attendance rate", value: percent(rate), note: "Attendance ÷ tickets sold", ring: rate },
    { label: "Expected vs. actual", value: gap === undefined ? undefined : `${gap > 0 ? "+" : ""}${number(gap)}`,
      note: result.percentOfExpectedAttendance === undefined ? "Actual − expected attendance" : `${percent(result.percentOfExpectedAttendance)} of ${number(metrics.expectedAttendance)} expected` },
    { label: "Tickets sold", value: number(metrics.ticketsSold),
      note: result.percentOfCapacitySold === undefined ? "Add capacity to see percent sold" : `${percent(result.percentOfCapacitySold)} of ${number(metrics.capacity)} capacity` },
    { label: "Total revenue", value: money(metrics.revenue), note: "As submitted" },
    { label: "Revenue per attendee", value: money(result.revenuePerAttendee), note: "Revenue ÷ attendance" },
  ];
  return (
    <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tiles.map(({ label, value, note, ring }) => <div key={label} className="flex items-center gap-3 rounded-2xl border border-line-strong bg-white p-4 shadow-sm">
        {ring !== undefined && <Ring value={ring} />}
        <div className="min-w-0"><dt className="text-xs font-semibold text-slate-500">{label}</dt>
          <dd className="mt-1 text-xl font-bold break-words text-primary">{value ?? "N/A"}</dd>
          <dd className="mt-1 text-xs text-slate-500">{note}</dd></div>
      </div>)}
    </dl>
  );
}
