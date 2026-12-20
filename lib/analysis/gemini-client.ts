export type GeminiFailure = "configuration" | "rate-limit" | "unavailable" | "empty";

// The newest model is often overloaded on the free tier: it either answers 503
// or hangs. When it's busy (rate limited, a 408 timeout reply, a server error or no answer in time),
// the same request goes to the next model, which has its own free-tier limits.
// The shorter first timeout keeps the worst case at 90 seconds.
export const GEMINI_MODELS = [
  { name: "gemini-3.8-flash", timeoutMs: 30000 },
  { name: "gemini-3.5-flash", timeoutMs: 60000 },
] as const;

const isBusy = (status: number) => status === 408 || status === 429 || status >= 500;

// A list of field names means every field is a string. Pass a map of JSON schemas for other shapes.
export type ResponseFields = readonly string[] | Readonly<Record<string, object>>;

export async function generateStructuredContent<T>(
  prompt: string,
  fields: ResponseFields,
  isValid: (value: unknown) => value is T,
  apiKey: string | undefined,
  request: typeof fetch = fetch,
  preservePartial = false,
): Promise<{ ok: true; value: T } | { ok: false; reason: GeminiFailure; generatedText?: string }> {
  if (!apiKey) return { ok: false, reason: "configuration" };
  const properties: Record<string, object> = Array.isArray(fields)
    ? Object.fromEntries(fields.map((field) => [field, { type: "string" }]))
    : { ...fields };
  const payload = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: { type: "object", properties, required: Object.keys(properties) },
    },
  });
  let response: Response | undefined;
  for (const { name, timeoutMs } of GEMINI_MODELS) {
    try {
      response = await request(`https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: payload,
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch {
      console.error(`[gemini] Request to ${name} failed or timed out.`);
      response = undefined;
      continue;
    }
    if (response.ok || !isBusy(response.status)) break;
    console.error(`[gemini] ${name} is busy (HTTP ${response.status}).`);
  }
  if (!response) return { ok: false, reason: "unavailable" };
  if (!response.ok) {
    console.error(`[gemini] Request failed with HTTP ${response.status}.`);
    return { ok: false, reason: response.status === 429 ? "rate-limit" : "unavailable" };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    console.error("[gemini] Invalid response JSON.");
    return { ok: false, reason: "empty" };
  }
  if (!body || typeof body !== "object" || !("candidates" in body) || !Array.isArray(body.candidates)) {
    console.error("[gemini] Response has no candidates.");
    return { ok: false, reason: "empty" };
  }
  const candidate: unknown = body.candidates[0];
  if (!candidate || typeof candidate !== "object" || !("finishReason" in candidate) ||
      !("content" in candidate) ||
      !candidate.content || typeof candidate.content !== "object" ||
      !("parts" in candidate.content) || !Array.isArray(candidate.content.parts)) {
    console.error("[gemini] Response did not finish.");
    return { ok: false, reason: "empty" };
  }
  const parts: unknown[] = candidate.content.parts;
  const text = parts.flatMap((part) => {
    if (!part || typeof part !== "object" || !("text" in part) || typeof part.text !== "string" ||
        ("thought" in part && part.thought)) return [];
    return [part.text];
  }).join("\n").trim();
  const partial = preservePartial && text && (candidate.finishReason === "STOP" || candidate.finishReason === "MAX_TOKENS")
    ? { generatedText: text } : {};
  if (candidate.finishReason !== "STOP") {
    console.error("[gemini] Response did not finish.");
    return { ok: false, reason: "empty", ...partial };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    console.error("[gemini] Invalid or empty generated JSON.");
    return { ok: false, reason: "empty", ...partial };
  }
  if (!isValid(parsed)) {
    console.error("[gemini] Generated content was incomplete or invalid.");
    return { ok: false, reason: "empty", ...partial };
  }
  return { ok: true, value: parsed };
}
