"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { analyzeEvent, type AnalysisState } from "./analysis-action";
import type { AnalysisInput, MetricField } from "@/lib/analysis/rules";
import type { SavedAnalysis } from "@/lib/analysis/data";
import type { EventRecord } from "@/lib/events/data";
import { CURRENCIES } from "@/lib/onboarding/event-settings-rules";
import { EventReport } from "./event-report";
import { TextSkeleton } from "@/app/_components/ui/skeleton";

const fields: { name: MetricField; label: string; step?: string }[] = [
  { name: "attendance", label: "Actual attendance" },
  { name: "capacity", label: "Event capacity" },
  { name: "ticketsSold", label: "Tickets sold" },
  { name: "revenue", label: "Revenue", step: "0.01" },
  { name: "engagedAttendees", label: "Attendees who participated in an activity" },
  { name: "ageUnder18", label: "Under 18" },
  { name: "age18to24", label: "18–24" },
  { name: "age25to34", label: "25–34" },
  { name: "age35to44", label: "35–44" },
  { name: "age45to54", label: "45–54" },
  { name: "age55plus", label: "55 and over" },
];

const initial: AnalysisInput = {
  endedAt: "", startOffset: "", currency: "", attendance: "", capacity: "", ticketsSold: "", revenue: "", engagedAttendees: "",
  ageUnder18: "", age18to24: "", age25to34: "", age35to44: "", age45to54: "", age55plus: "",
  consent: false,
};
const inputClass = "mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-primary";

export function AnalysisForm({ event, initialReport }: {
  event: Pick<EventRecord, "id" | "name" | "event_date" | "event_time" | "location">;
  initialReport: SavedAnalysis | null;
}) {
  const [values, setValues] = useState(initial);
  const [state, action, pending] = useActionState<AnalysisState, FormData>(analyzeEvent.bind(null, event.id), {});
  const currentReport = state.saved ?? initialReport;
  const reportRef = useRef<HTMLDivElement>(null);
  const newReportAt = state.saved?.generatedAt;

  // The report sits above the form, usually off-screen, so take the organizer to it.
  useEffect(() => {
    const report = reportRef.current;
    if (!newReportAt || !report) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    report.focus({ preventScroll: true });
    report.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }, [newReportAt]);
  const set = (name: keyof AnalysisInput, value: string | boolean) => setValues((current) => ({ ...current, [name]: value }));
  const metric = ({ name, label, step }: (typeof fields)[number]) => (
    <label key={name} className="block text-sm font-medium text-primary">
      {label}
      <input className={inputClass} name={name} type="number" min="0" step={step ?? "1"}
        value={values[name]} onChange={(e) => set(name, e.target.value)} aria-invalid={!!state.errors?.[name]} />
      {state.errors?.[name] && <span className="mt-1 block text-red-700">{state.errors[name]}</span>}
    </label>
  );
  return (
    <>
    <div ref={reportRef} tabIndex={-1} className="scroll-mt-6 outline-none">
      {currentReport ? <EventReport event={event} analysis={currentReport} isNew={!!state.saved && !state.message && !state.errors} /> :
        pending ? <div aria-hidden="true" className="rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8"><TextSkeleton /></div> :
        <p className="text-sm text-primary-light">No post-event report yet. Generate one below.</p>}
    </div>
    <section className="space-y-4 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-primary">Post-event AI analysis</h2>
      <p className="text-sm text-primary-light">After the event ends, enter its actual end time and any available totals. Your report and submitted metrics are saved. Generating a new report replaces the previous report.</p>
      <p className="text-sm text-primary-light">Only the numbers below and expected attendance, if set, are sent to Google Gemini. Google may use free-tier submissions to improve its products, and human reviewers may process them. Do not enter sensitive, personal or confidential data.</p>
      <form action={action} className="space-y-5">
        <label className="block text-sm font-medium text-primary">
          Actual event end (UTC)
          <input className={inputClass} name="endedAt" type="datetime-local" required value={values.endedAt}
            onChange={(e) => set("endedAt", e.target.value)} aria-invalid={!!state.errors?.endedAt} />
          {state.errors?.endedAt && <span className="mt-1 block text-red-700">{state.errors.endedAt}</span>}
        </label>
        <label className="block text-sm font-medium text-primary">
          UTC offset at the event start
          <input className={inputClass} name="startOffset" required placeholder="-05:00" value={values.startOffset}
            onChange={(e) => set("startOffset", e.target.value)} aria-invalid={!!state.errors?.startOffset} />
          <span className="mt-1 block text-primary-light">Use the offset in effect at the event location on its start date, including daylight saving time.</span>
          {state.errors?.startOffset && <span className="mt-1 block text-red-700">{state.errors.startOffset}</span>}
        </label>
        <div className="grid gap-4 sm:grid-cols-2">{fields.slice(0, 4).map(metric)}
          <label className="block text-sm font-medium text-primary">
            Revenue currency
            <select className={inputClass} name="currency" value={values.currency}
              onChange={(e) => set("currency", e.target.value)} aria-invalid={!!state.errors?.currency}>
              <option value="">Select a currency</option>
              {CURRENCIES.map(({ code, label }) => <option key={code} value={code}>{code} — {label}</option>)}
            </select>
            {state.errors?.currency && <span className="mt-1 block text-red-700">{state.errors.currency}</span>}
          </label>
        </div>
        <div>
          {metric(fields[4])}
          <p className="mt-1 text-sm text-primary-light">Optional: count each attendee once, even if they joined multiple activities.</p>
        </div>
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold text-primary">Attendance by age (optional aggregate counts)</legend>
          <div className="grid gap-4 sm:grid-cols-3">{fields.slice(5).map(metric)}</div>
        </fieldset>
        {state.errors?.metrics && <p role="alert" className="text-sm text-red-700">{state.errors.metrics}</p>}
        <label className="flex items-start gap-2 text-sm text-primary">
          <input className="mt-1" type="checkbox" name="consent" required checked={values.consent}
            onChange={(e) => set("consent", e.target.checked)} />
          <span>I am authorized to share these aggregate numbers with Google for analysis.</span>
        </label>
        {state.errors?.consent && <p role="alert" className="text-sm text-red-700">{state.errors.consent}</p>}
        <button type="submit" disabled={pending} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {pending ? "Generating analysis..." : "Generate analysis"}
        </button>
        {pending && <p role="status" className="text-sm text-primary-light">Generating analysis… This can take up to a minute and a half.</p>}
        {state.message && <p role="alert" className="text-sm text-red-700">{state.message}</p>}
      </form>
    </section>
    </>
  );
}
