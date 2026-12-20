import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateEventSuggestions } from "./generate-suggestions.ts";
import { createSuggestionCache, isEventSuggestion, type SuggestionResult } from "./suggestions.ts";

const suggestion = {
  name: "Artists' Workshop", date: "", time: "", location: "",
  description: "A creative workshop for local artists.", attendance: "",
};

describe("event suggestions", () => {
  it("requests structured suggestions using only the brief", async () => {
    const request: typeof fetch = async (_url, options) => {
      const payload = JSON.parse(String(options?.body));
      const prompt: string = payload.contents[0].parts[0].text;
      assert.deepEqual(JSON.parse(prompt.split("\n").at(-1) ?? ""), { brief: "Local artists" });
      assert.deepEqual(payload.generationConfig.responseJsonSchema.required,
        ["name", "date", "time", "location", "description", "attendance"]);
      return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(suggestion) }] } }] });
    };
    assert.deepEqual(await generateEventSuggestions("Local artists", "test-key", request),
      { ok: true, value: suggestion });
  });

  it("accepts partial suggestions but rejects empty, malformed and invalid details", () => {
    assert.equal(isEventSuggestion(suggestion), true);
    for (const invalid of [
      null, { ...suggestion, name: "", description: "" }, { ...suggestion, name: 7 },
      { ...suggestion, date: "2027-02-29" }, { ...suggestion, time: "25:00" },
      { ...suggestion, attendance: "-2" }, { ...suggestion, description: "a".repeat(5001) },
    ]) assert.equal(isEventSuggestion(invalid), false);
  });

  it("caches successful matching briefs locally but retries failures", async () => {
    const cached = createSuggestionCache();
    let calls = 0;
    const generate = async (): Promise<SuggestionResult> => {
      calls++;
      return calls === 1 ? { ok: false, message: "Try again" } : { ok: true, suggestions: suggestion };
    };
    assert.equal((await cached(" brief ", generate)).ok, false);
    assert.equal((await cached("brief", generate)).ok, true);
    assert.equal((await cached(" brief ", generate)).ok, true);
    assert.equal(calls, 2);
    await cached("different brief", generate);
    assert.equal(calls, 3);
    await createSuggestionCache()("brief", generate);
    assert.equal(calls, 4);
  });

  it("evicts old responses when the per-page cache is full", async () => {
    const cached = createSuggestionCache();
    let calls = 0;
    const generate = async (): Promise<SuggestionResult> => {
      calls++;
      return { ok: true, suggestions: suggestion };
    };
    for (let i = 0; i < 21; i++) await cached(String(i), generate);
    await cached("0", generate);
    assert.equal(calls, 22);
  });
});
