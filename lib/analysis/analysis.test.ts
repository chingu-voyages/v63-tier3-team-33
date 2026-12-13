import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateAnalysis } from "./gemini.ts";
import { readAnalysisForm, validateAnalysis } from "./rules.ts";

const event = { event_date: "2026-01-15", event_time: "18:00:00", expected_attendance: 100 };
const now = new Date("2026-01-16T12:00:00Z");

function form() {
  const data = new FormData();
  data.set("endedAt", "2026-01-16T03:00");
  data.set("startOffset", "-05:00");
  data.set("consent", "on");
  data.set("attendance", "80");
  data.set("capacity", "120");
  data.set("ticketsSold", "90");
  data.set("revenue", "1234.50");
  data.set("engagedAttendees", "50");
  data.set("currency", "USD");
  data.set("age18to24", "20");
  return data;
}

describe("post-event analysis validation", () => {
  it("collects supplied aggregates and keeps expected attendance distinct", () => {
    const { errors, metrics } = validateAnalysis(readAnalysisForm(form()), event, now);
    assert.deepEqual(errors, {});
    assert.deepEqual(metrics, {
      attendance: 80, capacity: 120, ticketsSold: 90, revenue: 1234.5,
      currency: "USD", engagedAttendees: 50, age18to24: 20, expectedAttendance: 100,
    });
  });

  it("rejects future, malformed or pre-start end times using the supplied offset", () => {
    for (const end of ["2026-01-16T12:01", "2026-02-30T12:00", "2026-01-15T22:59"]) {
      const input = readAnalysisForm(form());
      assert.ok(validateAnalysis({ ...input, endedAt: end }, event, now).errors.endedAt, end);
    }
    const input = readAnalysisForm(form());
    assert.ok(validateAnalysis({ ...input, startOffset: "+14:30" }, event, now).errors.startOffset);
    assert.equal(validateAnalysis({ ...input, endedAt: "2026-01-15T23:00" }, event, now).errors.endedAt, undefined);
  });

  it("rejects missing consent and metrics, invalid numbers and impossible age totals", () => {
    const input = readAnalysisForm(new FormData());
    const errors = validateAnalysis(input, event, now).errors;
    assert.ok(errors.metrics && errors.consent && errors.endedAt && errors.startOffset);
    const invalid = { ...readAnalysisForm(form()), attendance: "2.5", capacity: "-1", revenue: "2.123", currency: "XYZ" };
    const bad = validateAnalysis(invalid, event, now).errors;
    assert.ok(bad.attendance && bad.capacity && bad.revenue && bad.currency);
    const counts = { ...readAnalysisForm(form()), attendance: "19" };
    assert.ok(validateAnalysis(counts, event, now).errors.metrics);
  });

  it("accepts zero or missing engagement and rejects counts greater than attendance", () => {
    const input = readAnalysisForm(form());
    assert.equal(validateAnalysis({ ...input, engagedAttendees: "0" }, event, now).metrics.engagedAttendees, 0);
    assert.equal(validateAnalysis({ ...input, engagedAttendees: "" }, event, now).metrics.engagedAttendees, undefined);
    assert.ok(validateAnalysis({ ...input, engagedAttendees: "81" }, event, now).errors.engagedAttendees);
  });
});

describe("Gemini analysis", () => {
  it("sends only supplied aggregates and returns generated text", async () => {
    let payload: unknown;
    const request: typeof fetch = async (url, options) => {
      assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
      assert.equal(new Headers(options?.headers).get("x-goog-api-key"), "synthetic-key");
      assert.equal(options?.cache, "no-store");
      assert.equal(typeof options?.body, "string");
      payload = JSON.parse(String(options?.body));
      return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: "Synthetic analysis." }] } }] });
    };
    const metrics = validateAnalysis(readAnalysisForm(form()), event, now).metrics;
    assert.deepEqual(await generateAnalysis(metrics, "synthetic-key", request), { ok: true, text: "Synthetic analysis." });
    const serialized = JSON.stringify(payload);
    for (const item of ['"attendance":80', '"ticketsSold":90', '"capacity":120', '"revenue":1234.5', '"age18to24":20']) {
      assert.ok(serialized.includes(item.replaceAll('"', '\\"')), item);
    }
    assert.ok(!serialized.includes("2026-01-15"));
  });

  it("handles configuration, rate limits, malformed responses and network errors", async () => {
    assert.deepEqual(await generateAnalysis({}, undefined), { ok: false, reason: "configuration" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => new Response(null, { status: 429 })), { ok: false, reason: "rate-limit" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [null] } }] })), { ok: false, reason: "empty" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => { throw new Error("offline"); }), { ok: false, reason: "unavailable" });
  });
});
