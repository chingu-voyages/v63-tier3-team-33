import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateEventSuggestions } from "./generate-suggestions.ts";
import { isEventSuggestion } from "./suggestions.ts";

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
});
