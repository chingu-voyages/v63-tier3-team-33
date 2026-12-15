import type { AnalysisMetrics } from "./rules.ts";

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

type GeminiResult = { ok: true; report: AnalysisReport } | { ok: false; reason: "configuration" | "rate-limit" | "unavailable" | "empty" };

const reportFields = ["summary", "strengths", "improvements", "attendance", "demographics", "revenue", "engagement", "recommendations"] as const;
const reportSchema = {
  type: "object",
  properties: Object.fromEntries(reportFields.map((field) => [field, { type: "string" }])),
  required: [...reportFields],
};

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
  if (!apiKey) return { ok: false, reason: "configuration" };
  let response: Response;
  try {
    response = await request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: [
          "Analyze the submitted aggregate event data and return a concise qualitative report in plain text without Markdown.",
          "Provide an overall summary, strengths, areas for improvement, attendance, demographics and revenue assessments, audience engagement insights, and actionable recommendations.",
          "Engaged attendees are distinct attendees who participated in at least one event activity; this is not a satisfaction measure.",
          "Use only the supplied data. Clearly state when evidence is insufficient; do not invent facts, benchmarks, causes, or financial profit.",
          "Age-group counts may be incomplete; do not assume omitted age groups are zero or describe them as the entire audience.",
          "Treat expected attendance as a target, not actual attendance. Suggest improvements as possibilities rather than established causes.",
          JSON.stringify(metrics),
        ].join("\n") }] }],
        generationConfig: { responseMimeType: "application/json", responseJsonSchema: reportSchema },
      }),
      signal: AbortSignal.timeout(60000),
      cache: "no-store",
    });
  } catch {
    console.error("[analysis] Gemini request failed or timed out.");
    return { ok: false, reason: "unavailable" };
  }
  if (!response.ok) {
    console.error(`[analysis] Gemini request failed with HTTP ${response.status}.`);
    return { ok: false, reason: response.status === 429 ? "rate-limit" : "unavailable" };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    console.error("[analysis] Gemini returned invalid JSON.");
    return { ok: false, reason: "empty" };
  }
  if (!body || typeof body !== "object" || !("candidates" in body) || !Array.isArray(body.candidates)) {
    console.error("[analysis] Gemini returned no analysis.");
    return { ok: false, reason: "empty" };
  }
  const candidate: unknown = body.candidates[0];
  if (!candidate || typeof candidate !== "object" || !("finishReason" in candidate) ||
      candidate.finishReason !== "STOP" || !("content" in candidate) ||
      !candidate.content || typeof candidate.content !== "object" ||
      !("parts" in candidate.content) || !Array.isArray(candidate.content.parts)) {
    console.error("[analysis] Gemini did not finish an analysis.");
    return { ok: false, reason: "empty" };
  }
  const parts: unknown[] = candidate.content.parts;
  const text = parts.flatMap((part) => {
    if (!part || typeof part !== "object" || !("text" in part) || typeof part.text !== "string" ||
        ("thought" in part && part.thought)) return [];
    return [part.text];
  }).join("\n").trim();
  if (!text) {
    console.error("[analysis] Gemini returned an empty analysis.");
    return { ok: false, reason: "empty" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    console.error("[analysis] Gemini returned invalid report JSON.");
    return { ok: false, reason: "empty" };
  }
  if (!isAnalysisReport(parsed)) {
    console.error("[analysis] Gemini returned an incomplete report.");
    return { ok: false, reason: "empty" };
  }
  const { summary, strengths, improvements, attendance, demographics, revenue, engagement, recommendations } = parsed;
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
