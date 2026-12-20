import { BarChart } from "./bar-chart";
import { PerformanceMetrics } from "./performance-metrics";
import { FormAlert } from "@/app/(auth)/_components/form";
import type { SavedAnalysis } from "@/lib/analysis/data";
import { RECOMMENDATION_GROUPS, type RecommendationGroup, type Recommendations } from "@/lib/analysis/gemini";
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

const recommendationGroups: Record<RecommendationGroup, { title: string; missing: string }> = {
  attendance: {
    title: "Increase attendance",
    missing: "Actual attendance wasn't provided. Add it to get attendance recommendations.",
  },
  revenue: {
    title: "Improve revenue",
    missing: "Revenue wasn't provided. Add it to get revenue recommendations.",
  },
  targeting: {
    title: "Audience targeting",
    missing: "Attendance by age wasn't provided. Add it to get targeting recommendations.",
  },
};

export function EventReport({ event, analysis, isNew = false }: {
  event: EventOverview; analysis: SavedAnalysis; isNew?: boolean;
}) {
  const { metrics, report } = analysis;
  const insights = [
    ["Overall performance", report.summary],
    ["Strengths", report.strengths],
    ["Areas for improvement", report.improvements],
    ["Attendance analysis", report.attendance],
    ["Demographics analysis", report.demographics],
    ["Revenue analysis", report.revenue],
    ["Audience engagement", report.engagement],
  ];

  return (
    <section aria-labelledby="event-report" className="space-y-6 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      {isNew && <FormAlert tone="success">New report generated just now.</FormAlert>}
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
      <section aria-labelledby="report-recommendations">
        <h3 id="report-recommendations" className="font-semibold text-primary">Recommendations</h3>
        <p className="mt-1 text-sm text-primary-light">Ideas to try at your next event, based on the numbers above.</p>
        {typeof report.recommendations === "string" ? (
          <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-line-strong p-4 text-sm text-primary-light">{report.recommendations}</p>
        ) : <RecommendationLists recommendations={report.recommendations} />}
      </section>
    </section>
  );
}

function RecommendationLists({ recommendations }: { recommendations: Recommendations }) {
  return (
    <div className="mt-3 divide-y divide-line-strong rounded-xl border border-line-strong">
      {RECOMMENDATION_GROUPS.map((group) => {
        const { title, missing } = recommendationGroups[group];
        const actions = recommendations[group];
        const headingId = `recommendations-${group}`;
        return actions.length ? (
          <section key={group} aria-labelledby={headingId} className="p-4">
            <h4 id={headingId} className="text-sm font-semibold text-primary">{title}</h4>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-primary-light">
              {actions.map((action, index) => <li key={index} className="break-words">{action}</li>)}
            </ul>
          </section>
        ) : (
          <section key={group} aria-labelledby={headingId} className="px-4 py-3 sm:flex sm:items-baseline sm:gap-3">
            <h4 id={headingId} className="shrink-0 text-sm font-semibold text-slate-500">{title}</h4>
            <p className="text-sm text-slate-500">{missing}</p>
          </section>
        );
      })}
    </div>
  );
}
