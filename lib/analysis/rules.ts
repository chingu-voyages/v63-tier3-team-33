import { isCurrency } from "../onboarding/event-settings-rules.ts";

export const METRIC_FIELDS = [
  "attendance", "capacity", "ticketsSold", "revenue", "engagedAttendees",
  "ageUnder18", "age18to24", "age25to34", "age35to44", "age45to54", "age55plus",
] as const;

export type MetricField = (typeof METRIC_FIELDS)[number];
export type AnalysisInput = Record<MetricField | "endedAt" | "startOffset" | "currency", string> & { consent: boolean };
export type AnalysisErrors = Partial<Record<keyof AnalysisInput | "metrics", string>>;
export type AnalysisMetrics = Partial<Record<MetricField, number>> & {
  currency?: string;
  expectedAttendance?: number;
};

export function isAnalysisMetrics(value: unknown): value is AnalysisMetrics {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value);
  return entries.every(([key, item]) => {
    if (key === "currency") return typeof item === "string" && isCurrency(item);
    if (key !== "expectedAttendance" && !METRIC_FIELDS.some((field) => field === key)) return false;
    return typeof item === "number" && Number.isFinite(item) && item >= 0 &&
      (key === "revenue" || Number.isInteger(item));
  }) && (!entries.some(([key]) => key === "revenue") ||
    entries.some(([key]) => key === "currency"));
}

export function readAnalysisForm(form: FormData): AnalysisInput {
  const field = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    endedAt: field("endedAt"), startOffset: field("startOffset"), currency: field("currency"),
    attendance: field("attendance"), capacity: field("capacity"),
    ticketsSold: field("ticketsSold"), revenue: field("revenue"), engagedAttendees: field("engagedAttendees"),
    ageUnder18: field("ageUnder18"), age18to24: field("age18to24"),
    age25to34: field("age25to34"), age35to44: field("age35to44"),
    age45to54: field("age45to54"), age55plus: field("age55plus"),
    consent: form.get("consent") === "on",
  };
}

export function validateAnalysis(
  input: AnalysisInput,
  event: { event_date: string; event_time: string; expected_attendance: number | null },
  now: Date,
): { errors: AnalysisErrors; metrics: AnalysisMetrics } {
  const errors: AnalysisErrors = {};
  const metrics: AnalysisMetrics = {};
  const end = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.endedAt)
    ? new Date(`${input.endedAt}:00Z`) : new Date(NaN);
  const offset = /^([+-])(\d{2}):([0-5]\d)$/.exec(input.startOffset);
  const hours = offset ? Number(offset[2]) : 0;
  const minutes = offset ? Number(offset[3]) : 0;
  const validOffset = !!offset && hours <= 14 && (hours !== 14 || minutes === 0);
  if (!validOffset) errors.startOffset = "Enter the event start's UTC offset, for example -05:00 or +00:00.";
  const offsetMinutes = offset ? (hours * 60 + minutes) * (offset[1] === "+" ? 1 : -1) : 0;
  const start = Date.parse(`${event.event_date}T${event.event_time.slice(0, 5)}:00Z`) - offsetMinutes * 60000;
  if (!Number.isFinite(end.getTime()) || end.toISOString().slice(0, 16) !== input.endedAt ||
      end.getTime() > now.getTime() || (validOffset && end.getTime() < start)) {
    errors.endedAt = "Enter the actual end time in UTC, after the event began and no later than now.";
  }
  if (!input.consent) errors.consent = "Confirm that you can share these aggregates with Google.";
  if (!METRIC_FIELDS.some((field) => input[field])) errors.metrics = "Enter at least one post-event metric.";

  for (const field of METRIC_FIELDS) {
    const value = input[field];
    if (!value) continue;
    const valid = field === "revenue"
      ? /^\d{1,9}(\.\d{1,2})?$/.test(value)
      : /^\d{1,9}$/.test(value);
    if (!valid) errors[field] = field === "revenue"
      ? "Enter a non-negative amount with up to two decimal places."
      : "Enter a non-negative whole number of up to nine digits.";
    else metrics[field] = Number(value);
  }
  if (input.revenue) {
    if (!isCurrency(input.currency)) errors.currency = "Select a supported currency.";
    else metrics.currency = input.currency;
  }
  const ages = METRIC_FIELDS.filter((field) => field.startsWith("age"));
  const ageTotal = ages.reduce((total, field) => total + (metrics[field] ?? 0), 0);
  if (metrics.attendance !== undefined && ageTotal > metrics.attendance) {
    errors.metrics = "The age-group total cannot exceed actual attendance.";
  }
  if (metrics.attendance !== undefined && metrics.engagedAttendees !== undefined &&
      metrics.engagedAttendees > metrics.attendance) {
    errors.engagedAttendees = "Engaged attendees cannot exceed actual attendance.";
  }
  if (event.expected_attendance !== null) metrics.expectedAttendance = event.expected_attendance;
  return { errors, metrics };
}
