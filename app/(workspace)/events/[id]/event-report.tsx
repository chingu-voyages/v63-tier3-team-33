import { BarChart } from "./bar-chart";
import { PerformanceMetrics } from "./performance-metrics";
import type { SavedAnalysis } from "@/lib/analysis/data";
import type { MetricField } from "@/lib/analysis/rules";
import type { EventRecord } from "@/lib/events/data";

type EventOverview = Pick<EventRecord, "name" | "event_date" | "event_time" | "location">;

const ageGroups: { field: MetricField; label: string }[] = [
  { field: "ageUnder18", label: "Under 18" },
  { field: "age18to24", label: "18–24" },
  { field: "age25to34", label: "25–34" },
  { field: "age35to44", label: "35–44" },
  { field: "age45to54", label: "45–54" },
  { field: "age55plus", label: "55 and over" },
];

export function EventReport({ event, analysis }: { event: EventOverview; analysis: SavedAnalysis }) {
  const { metrics, report } = analysis;
  const insights = [
    ["Overall performance", report.summary],
    ["Strengths", report.strengths],
    ["Areas for improvement", report.improvements],
    ["Attendance analysis", report.attendance],
    ["Demographics analysis", report.demographics],
    ["Revenue analysis", report.revenue],
    ["Audience engagement", report.engagement],
    ["Recommendations", report.recommendations],
  ];

  return (
    <section aria-labelledby="event-report" className="space-y-6 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      <div>
        <h2 id="event-report" className="text-xl font-bold text-primary">Post-event report</h2>
        <p className="mt-1 text-sm text-primary-light">Generated {new Date(analysis.generatedAt).toISOString().replace("T", " ").slice(0, 16)} UTC</p>
        <p className="mt-1 text-sm text-primary-light">AI-generated insights can be inaccurate. Check them against your records.</p>
      </div>
      <section aria-labelledby="report-overview">
        <h3 id="report-overview" className="font-semibold text-primary">Event overview</h3>
        <p className="mt-1 break-words text-sm text-primary-light">{event.name} · {event.event_date} at {event.event_time.slice(0, 5)} · {event.location}</p>
      </section>
      <section aria-labelledby="report-metrics">
        <h3 id="report-metrics" className="font-semibold text-primary">Performance numbers</h3>
        <p className="mt-1 text-sm text-primary-light">Calculated from the numbers you submitted, not by AI. N/A means a needed number is missing or zero.</p>
        <PerformanceMetrics metrics={metrics} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <BarChart title="From capacity to turnout" bars={[
            { label: "Capacity", value: metrics.capacity }, { label: "Expected attendance", value: metrics.expectedAttendance },
            { label: "Tickets sold", value: metrics.ticketsSold }, { label: "Actual attendance", value: metrics.attendance },
            { label: "Took part in activities", value: metrics.engagedAttendees },
          ]} />
          <BarChart title="Attendance by age" bars={ageGroups.map(({ field, label }) => ({ label, value: metrics[field] }))} />
        </div>
      </section>
      <section aria-labelledby="report-insights">
        <h3 id="report-insights" className="font-semibold text-primary">AI insights</h3>
        <div className="mt-3 space-y-4 rounded-xl border border-brand-200 bg-brand-50 p-4">
          {insights.map(([title, text]) => (
            <section key={title}>
              <h4 className="text-sm font-semibold text-primary">{title}</h4>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-primary-light">{text}</p>
            </section>
          ))}
        </div>
      </section>
    </section>
  );
}
