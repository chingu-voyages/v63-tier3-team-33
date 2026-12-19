import type { AnalysisMetrics } from "./rules.ts";
import { calculatePerformance, removeUnsupportedNumbers } from "./performance.ts";
import { generateStructuredContent, type GeminiFailure } from "./gemini-client.ts";

export type AnalysisReport = {
  summary: string;
  strengths: string;
  improvements: string;
  attendance: string;
  demographics: string;
  revenue: string;
  engagement: string;
  recommendations: string;
};

type GeminiResult = { ok: true; report: AnalysisReport } | { ok: false; reason: GeminiFailure };

const reportFields = ["summary", "strengths", "improvements", "attendance", "demographics", "revenue", "engagement", "recommendations"] as const;
export function isAnalysisReport(value: unknown): value is AnalysisReport {
  return !!value && typeof value === "object" &&
    reportFields.every((field) => Object.entries(value).some(
      ([key, entry]) => key === field && typeof entry === "string" && entry.trim().length > 0,
    ));
}

export async function generateAnalysis(
  metrics: AnalysisMetrics,
  apiKey: string | undefined,
  request: typeof fetch = fetch,
): Promise<GeminiResult> {
  const result = await generateStructuredContent([
    "Analyze the submitted aggregate event data and return a concise report in plain text without Markdown.",
    "Provide an overall summary, strengths, areas for improvement, attendance, demographics and revenue assessments, audience engagement insights, and actionable recommendations.",
    "Engaged attendees are distinct attendees who participated in at least one event activity; this is not a satisfaction measure.",
    "Use only the supplied data. Clearly state when evidence is insufficient; do not invent facts, benchmarks, causes, or financial profit.",
    "Age-group counts may be incomplete; do not assume omitted age groups are zero or describe them as the entire audience.",
    "Treat expected attendance as a target, not actual attendance. Suggest improvements as possibilities rather than established causes.",
    "Support the assessments with the supplied numbers and calculated figures, copied exactly. Do not calculate, estimate or state any other number, including in recommendations.",
    "Attendance rate is attendance divided by tickets sold. Attendance versus expected is actual minus expected.",
    `Calculated figures: ${JSON.stringify(calculatePerformance(metrics))}`,
    JSON.stringify(metrics),
  ].join("\n"), reportFields, isAnalysisReport, apiKey, request);
  if (!result.ok) return result;
  const { summary, strengths, improvements, attendance, demographics, revenue, engagement, recommendations } = Object.fromEntries(
    reportFields.map((field) => [field, removeUnsupportedNumbers(result.value[field], metrics)])) as AnalysisReport;
  return {
    ok: true,
    report: {
      summary, strengths, improvements,
      attendance: metrics.attendance === undefined ? "Actual attendance was not provided." : attendance,
      demographics: !Object.keys(metrics).some((field) => field.startsWith("age"))
        ? "Demographic data was not provided." : demographics,
      revenue: metrics.revenue === undefined ? "Revenue data was not provided." : revenue,
      engagement: metrics.engagedAttendees === undefined ? "Engagement data was not provided." : engagement,
      recommendations,
    },
  };
}
