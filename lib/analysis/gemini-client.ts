export type GeminiFailure = "configuration" | "rate-limit" | "unavailable" | "empty";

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
  let response: Response;
  try {
    response = await request("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: "object",
            properties,
            required: Object.keys(properties),
          },
        },
      }),
      signal: AbortSignal.timeout(60000),
      cache: "no-store",
    });
  } catch {
    console.error("[gemini] Request failed or timed out.");
    return { ok: false, reason: "unavailable" };
  }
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
