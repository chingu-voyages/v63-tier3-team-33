"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import { controlClass, Label } from "@/app/onboarding/_components/form-controls";
import type { ComparisonInput, ComparisonValues } from "@/lib/comparison/rules";
import { submitComparison, type ComparisonState } from "./comparison-action";

const fields = [
  { name: "endedAt", label: "Actual event end (UTC)", type: "datetime-local", required: true },
  { name: "startOffset", label: "UTC offset at event start", type: "text", required: true, placeholder: "-05:00" },
  { name: "registrations", label: "Registrations", type: "number", required: false },
  { name: "attendance", label: "Actual attendance", type: "number", required: false },
] as const;

export function ComparisonForm({ eventId, saved, reportAttendance }: {
  eventId: string; saved: ComparisonValues | null; reportAttendance?: number;
}) {
  const [values, setValues] = useState<ComparisonInput>({
    endedAt: saved?.endedAt ?? "", startOffset: saved?.startOffset ?? "",
    registrations: saved?.registrations?.toString() ?? "",
    attendance: saved ? saved.attendance?.toString() ?? "" : reportAttendance?.toString() ?? "",
  });
  const [state, action, pending] = useActionState<ComparisonState, FormData>(submitComparison.bind(null, eventId), {});
  return (
    <section className="space-y-4 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      <div>
        <h2 className="text-xl font-bold text-primary">Event comparison data</h2>
        <p className="mt-2 text-sm text-primary-light">After the event ends, confirm its end time and enter any available counts to make it eligible for comparison. Missing counts appear as N/A.</p>
        <p className="mt-2 text-sm text-primary-light">These counts are saved separately from the AI report. Use the UTC offset in effect at the event start, including daylight saving time.</p>
        {!saved && reportAttendance !== undefined && <p className="mt-2 text-sm text-primary-light">Attendance was prefilled from your saved report; confirm it before saving.</p>}
      </div>
      <form action={action} noValidate className="space-y-4">
        <FormAlert>{state.message}</FormAlert>
        {state.saved && fields.every(({ name }) => values[name] === state.saved?.[name]) &&
          <FormAlert tone="success">Comparison data saved. <Link href="/events/compare" className="underline">Compare events</Link></FormAlert>}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const error = state.errors?.[field.name];
            return <div key={field.name}>
              <Label htmlFor={`comparison-${field.name}`} required={field.required}>{field.label}</Label>
              <input id={`comparison-${field.name}`} name={field.name} type={field.type} required={field.required}
                placeholder={"placeholder" in field ? field.placeholder : undefined}
                min={field.type === "number" ? 0 : undefined} step={field.type === "number" ? 1 : undefined}
                value={values[field.name]} onChange={(e) => setValues({ ...values, [field.name]: e.target.value })}
                aria-invalid={error ? true : undefined} aria-describedby={error ? `comparison-${field.name}-error` : undefined}
                className={`${controlClass} h-11 px-4`} />
              <FieldError id={`comparison-${field.name}-error`}>{error}</FieldError>
            </div>;
          })}
        </div>
        <button disabled={pending} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {pending ? "Saving..." : "Save comparison data"}
        </button>
      </form>
    </section>
  );
}
