import type { AnalysisMetrics } from "./rules.ts";

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** Figures are left out when the data needed to calculate them is missing. */
export function calculatePerformance(metrics: AnalysisMetrics) {
  const { attendance, expectedAttendance, ticketsSold, capacity, revenue } = metrics;
  const divide = (part?: number, whole?: number) => part === undefined || !whole ? undefined : part / whole;
  const percent = (part?: number, whole?: number) => {
    const value = divide(part, whole);
    return value === undefined ? undefined : round(value * 100, 1);
  };
  const remaining = (whole?: number, part?: number) =>
    whole === undefined || part === undefined || part > whole ? undefined : whole - part;
  const perAttendee = divide(revenue, attendance);
  return {
    attendanceRatePercent: percent(attendance, ticketsSold),
    percentOfExpectedAttendance: percent(attendance, expectedAttendance),
    attendanceVersusExpected: attendance === undefined || expectedAttendance === undefined ? undefined : attendance - expectedAttendance,
    percentOfCapacitySold: percent(ticketsSold, capacity),
    noShows: remaining(ticketsSold, attendance),
    unsoldTickets: remaining(capacity, ticketsSold),
    revenuePerAttendee: perAttendee === undefined ? undefined : round(perAttendee, 2),
  };
}

export const AGE_LABELS = /\bunder[\s-]*18s?\b|\b(?:18|25|35|45)\s*(?:[-–—]|to)\s*(?:24|34|44|54)(?:s\b|\b)|\b55\s*(?:\+|(?:and|or) (?:over|older|above))/gi;

export const REMOVED_TEXT = "The AI's text was removed because it used numbers your data doesn't support.";

/** Drops sentences citing a number that is neither submitted nor calculated. */
export function removeUnsupportedNumbers(text: string, metrics: AnalysisMetrics): string {
  const calculated = Object.entries(calculatePerformance(metrics));
  const percents = calculated.filter(([key]) => /percent/i.test(key)).map(([, value]) => value);
  const amounts = [...Object.values(metrics), ...calculated.filter(([key]) => !/percent/i.test(key)).map(([, value]) => value)];
  const supported = (sentence: string) => [...sentence.replace(AGE_LABELS, "").matchAll(/(\d[\d,]*(?:\.\d+)?)(\s*(?:%|percent))?/gi)]
    .every(([, digits, isPercent]) => (isPercent ? percents : amounts).some((value) => typeof value === "number" &&
      [0, 1, 2].some((places) => round(Math.abs(value), places) === Number(digits.replaceAll(",", "")))));
  return text.split(/(?<=[.!?])(?=\s)|(?<=\n)/).filter(supported).join("").trim() || REMOVED_TEXT;
}
