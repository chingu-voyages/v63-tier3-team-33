import type { AnalysisMetrics } from "./rules.ts";
import { AGE_LABELS, calculatePerformance, removeUnsupportedNumbers } from "./performance.ts";
import { generateStructuredContent, type GeminiFailure } from "./gemini-client.ts";

export const RECOMMENDATION_GROUPS = ["attendance", "revenue", "targeting"] as const;
export type RecommendationGroup = (typeof RECOMMENDATION_GROUPS)[number];
export type Recommendations = Record<RecommendationGroup, string[]>;

type ReportText = {
  summary: string;
  strengths: string;
  improvements: string;
  attendance: string;
  demographics: string;
  revenue: string;
  engagement: string;
};

export type AnalysisReport = ReportText & { recommendations: Recommendations };
// Reports saved before SCRUM-23 hold recommendations as one paragraph.
export type SavedReport = ReportText & { recommendations: Recommendations | string };

type GeminiResult = { ok: true; report: AnalysisReport } | { ok: false; reason: GeminiFailure };

const textFields = ["summary", "strengths", "improvements", "attendance", "demographics", "revenue", "engagement"] as const;
const MIN_ACTIONS = 2;
const MAX_ACTIONS = 4;
const MAX_ACTION_LENGTH = 500;

const actionList = { type: "array", items: { type: "string" }, minItems: MIN_ACTIONS, maxItems: MAX_ACTIONS };
const responseFields = {
  ...Object.fromEntries(textFields.map((field) => [field, { type: "string" }])),
  recommendations: {
    type: "object",
    properties: Object.fromEntries(RECOMMENDATION_GROUPS.map((group) => [group, actionList])),
    required: [...RECOMMENDATION_GROUPS],
  },
};

function ownValue(value: object, key: string): unknown {
  return Object.entries(value).find(([entry]) => entry === key)?.[1];
}

function hasReportText(value: unknown): value is ReportText {
  return !!value && typeof value === "object" && textFields.every((field) => {
    const text = ownValue(value, field);
    return typeof text === "string" && text.trim().length > 0;
  });
}

// Gemini must return at least two actions per group. A saved group can be empty
// when the organizer didn't enter the data it needs.
function isRecommendations(value: unknown, minActions: number): value is Recommendations {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return RECOMMENDATION_GROUPS.every((group) => {
    const actions = ownValue(value, group);
    return Array.isArray(actions) && actions.length >= minActions && actions.length <= MAX_ACTIONS &&
      actions.every((action) => typeof action === "string" && action.trim().length > 0 && action.length <= MAX_ACTION_LENGTH);
  });
}

export function isAnalysisReport(value: unknown): value is AnalysisReport {
  return hasReportText(value) && isRecommendations(ownValue(value, "recommendations"), MIN_ACTIONS);
}

export function isSavedReport(value: unknown): value is SavedReport {
  if (!hasReportText(value)) return false;
  const recommendations = ownValue(value, "recommendations");
  return (typeof recommendations === "string" && recommendations.trim().length > 0) ||
    isRecommendations(recommendations, 0);
}

// An action counts as grounded when it quotes at least one submitted figure.
// Commas and currency symbols are ignored, so "£1,234.50" matches 1234.5.
function citesFigure(action: string, figures: number[]): boolean {
  const numbers = action.replace(AGE_LABELS, " ").match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  return numbers.some((text) => {
    const value = Number(text.replaceAll(",", ""));
    return figures.some((figure) => Math.abs(figure - value) < 0.005);
  });
}

const groundedActions = (actions: string[], figures: number[], metrics: AnalysisMetrics) =>
  actions.map((action) => removeUnsupportedNumbers(action, metrics)).filter((action) => citesFigure(action, figures));

export async function generateAnalysis(
  metrics: AnalysisMetrics,
  apiKey: string | undefined,
  request: typeof fetch = fetch,
): Promise<GeminiResult> {
  const hasAges = Object.keys(metrics).some((field) => field.startsWith("age"));
  const result = await generateStructuredContent([
    "Analyze the submitted aggregate event data and return a concise qualitative report in plain text without Markdown.",
    "Provide an overall summary, strengths, areas for improvement, attendance, demographics and revenue assessments, and audience engagement insights.",
    "Then give recommendations as three lists of two to four practical actions the organizer can take at their next similar event: attendance (ways to increase attendance and reduce no-shows), revenue (opportunities to improve revenue generation) and targeting (opportunities for better audience targeting, using the age breakdown).",
    "Base each action on a specific supplied figure and quote that figure exactly as it appears in the data. Keep each action to one or two sentences and do not repeat an action across lists.",
    "Engaged attendees are distinct attendees who participated in at least one event activity; this is not a satisfaction measure.",
    "Use only the supplied data. Clearly state when evidence is insufficient; do not invent facts, benchmarks, causes, or financial profit.",
    "Age-group counts may be incomplete; do not assume omitted age groups are zero or describe them as the entire audience.",
    "Treat expected attendance as a target, not actual attendance. Suggest improvements as possibilities rather than established causes.",
    "Support the assessments with the supplied numbers and calculated figures, copied exactly. Do not calculate, estimate or state any other number, including in recommendations.",
    "Attendance rate is attendance divided by tickets sold. Attendance versus expected is actual minus expected.",
    `Calculated figures: ${JSON.stringify(calculatePerformance(metrics))}`,
    JSON.stringify(metrics),
  ].join("\n"), responseFields, isAnalysisReport, apiKey, request);
  if (!result.ok) return result;
  const { summary, strengths, improvements, attendance, demographics, revenue, engagement, recommendations } = result.value;
  const figures = Object.values(metrics).filter((value) => typeof value === "number");
  // Generic advice that quotes none of the organizer's figures is dropped.
  // A group needs at least two grounded actions, otherwise the organizer tries again.
  const hasData: Record<RecommendationGroup, boolean> = {
    attendance: metrics.attendance !== undefined,
    revenue: metrics.revenue !== undefined,
    targeting: hasAges,
  };
  const grounded: Recommendations = { attendance: [], revenue: [], targeting: [] };
  for (const group of RECOMMENDATION_GROUPS) {
    if (hasData[group]) grounded[group] = groundedActions(recommendations[group], figures, metrics);
  }
  if (RECOMMENDATION_GROUPS.some((group) => hasData[group] && grounded[group].length < MIN_ACTIONS)) {
    console.error("[gemini] Too few recommendations quoted the submitted figures.");
    return { ok: false, reason: "empty" };
  }
  const clean = (text: string) => removeUnsupportedNumbers(text, metrics);
  return {
    ok: true,
    report: {
      summary: clean(summary), strengths: clean(strengths), improvements: clean(improvements),
      attendance: metrics.attendance === undefined ? "Actual attendance was not provided." : clean(attendance),
      demographics: hasAges ? clean(demographics) : "Demographic data was not provided.",
      revenue: metrics.revenue === undefined ? "Revenue data was not provided." : clean(revenue),
      engagement: metrics.engagedAttendees === undefined ? "Engagement data was not provided." : clean(engagement),
      recommendations: grounded,
    },
  };
}
