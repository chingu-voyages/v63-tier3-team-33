import type { AnalysisMetrics } from "./rules.ts";

type GeminiResult = { ok: true; text: string } | { ok: false; reason: "configuration" | "rate-limit" | "unavailable" | "empty" };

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
        contents: [{ parts: [{ text: "Analyze this event's aggregate performance. Clearly identify missing data and avoid inventing facts. Provide concise observations and recommendations.\n" + JSON.stringify(metrics) }] }],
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
  return { ok: true, text };
}
