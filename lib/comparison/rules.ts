import { validateEventEnd } from "../events/timing.ts";

export type ComparisonInput = { endedAt: string; startOffset: string; registrations: string; attendance: string };
export type ComparisonErrors = Partial<Record<keyof ComparisonInput, string>>;
export type ComparisonValues = { endedAt: string; startOffset: string; registrations: number | null; attendance: number | null };
export type ComparisonEvent = {
  id: string; name: string; date: string; registrations: number | null;
  attendance: number | null; target: number | null;
};

export function readComparisonForm(form: FormData): ComparisonInput {
  const field = (name: keyof ComparisonInput) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  return { endedAt: field("endedAt"), startOffset: field("startOffset"),
    registrations: field("registrations"), attendance: field("attendance") };
}

export function validateComparison(input: ComparisonInput, event: { event_date: string; event_time: string }, now: Date):
  { errors: ComparisonErrors; values: ComparisonValues } {
  const errors: ComparisonErrors = validateEventEnd(input.endedAt, input.startOffset, event, now);
  for (const field of ["registrations", "attendance"] as const) {
    if (input[field] && !/^\d{1,9}$/.test(input[field])) {
      errors[field] = "Enter a non-negative whole number of up to nine digits.";
    }
  }
  return {
    errors,
    values: {
      endedAt: input.endedAt, startOffset: input.startOffset,
      registrations: input.registrations ? Number(input.registrations) : null,
      attendance: input.attendance ? Number(input.attendance) : null,
    },
  };
}

export function attendanceRate(attendance: number | null, registrations: number | null): string {
  if (attendance === null || registrations === null || registrations <= 0 ||
      !Number.isFinite(attendance) || !Number.isFinite(registrations) || attendance < 0) return "N/A";
  const rate = (attendance / registrations) * 100;
  return Number.isFinite(rate) ? `${Number(rate.toFixed(1))}%` : "N/A";
}

export function isCompleted(values: ComparisonValues, event: { event_date: string; event_time: string }, now: Date): boolean {
  return Object.keys(validateEventEnd(values.endedAt, values.startOffset, event, now)).length === 0;
}

export function buildComparison(events: ComparisonEvent[], selectedIds: string[]) {
  const selected = events.filter((event) => selectedIds.includes(event.id));
  if (selected.length < 2) return null;
  const count = (value: number | null) => value === null ? "N/A" : value.toLocaleString("en-US");
  return {
    events: selected,
    rows: [
      { label: "Registrations", values: selected.map((event) => count(event.registrations)) },
      { label: "Actual attendance", values: selected.map((event) => count(event.attendance)) },
      { label: "Attendance rate", values: selected.map((event) => attendanceRate(event.attendance, event.registrations)) },
      { label: "Target / expected attendance", values: selected.map((event) => count(event.target)) },
    ],
  };
}
