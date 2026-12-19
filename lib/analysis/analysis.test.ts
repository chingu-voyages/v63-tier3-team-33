import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateAnalysis, type AnalysisReport } from "./gemini.ts";
import { isAnalysisMetrics, readAnalysisForm, validateAnalysis } from "./rules.ts";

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

  it("accepts saved metrics only when their types and currency are valid", () => {
    assert.ok(isAnalysisMetrics({ age18to24: 0, revenue: 0, currency: "USD" }));
    for (const invalid of [null, [], { attendance: -1 }, { age18to24: 1.5 },
      { revenue: 10 }, { revenue: 10, currency: "XYZ" }, { extra: 1 }]) {
      assert.equal(isAnalysisMetrics(invalid), false);
    }
  });
});

describe("Gemini analysis", () => {
  const report: AnalysisReport = {
    summary: "Overall performance.",
    strengths: "Evidence of strengths.",
    improvements: "Areas for improvement.",
    attendance: "Attendance assessment.",
    demographics: "Demographics assessment.",
    revenue: "Revenue assessment.",
    engagement: "Engagement assessment.",
    recommendations: "Actionable recommendations.",
  };
  const response = (text: string) => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }],
  });

  it("requests and returns all report sections using only supplied aggregates", async () => {
    const request: typeof fetch = async (url, options) => {
      assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
      assert.equal(new Headers(options?.headers).get("x-goog-api-key"), "synthetic-key");
      assert.equal(options?.cache, "no-store");
      assert.equal(typeof options?.body, "string");
      const payload = JSON.parse(String(options?.body));
      const prompt = payload.contents[0].parts[0].text;
      assert.match(prompt, /strengths.*improvement.*attendance.*demographics.*revenue.*engagement.*recommendations/i);
      assert.match(prompt, /only the supplied data/i);
      assert.deepEqual(JSON.parse(prompt.split("\n").at(-1)), {
        attendance: 80, capacity: 120, ticketsSold: 90, revenue: 1234.5,
        currency: "USD", engagedAttendees: 50, age18to24: 20, expectedAttendance: 100,
      });
      assert.equal(payload.generationConfig.responseMimeType, "application/json");
      assert.deepEqual(payload.generationConfig.responseJsonSchema.required,
        ["summary", "strengths", "improvements", "attendance", "demographics", "revenue", "engagement", "recommendations"]);
      assert.ok(!JSON.stringify(payload).includes("2026-01-15"));
      return response(JSON.stringify(report));
    };
    const metrics = validateAnalysis(readAnalysisForm(form()), event, now).metrics;
    assert.deepEqual(await generateAnalysis(metrics, "synthetic-key", request), { ok: true, report });
  });

  it("reports missing metrics without treating zero values as missing", async () => {
    const request: typeof fetch = async () => response(JSON.stringify(report));
    assert.deepEqual(await generateAnalysis({ ticketsSold: 5 }, "synthetic", request), {
      ok: true,
      report: {
        ...report,
        attendance: "Actual attendance was not provided.",
        demographics: "Demographic data was not provided.",
        revenue: "Revenue data was not provided.",
        engagement: "Engagement data was not provided.",
      },
    });
    assert.deepEqual(await generateAnalysis({ attendance: 0, age18to24: 0, revenue: 0, engagedAttendees: 0 }, "synthetic", request), {
      ok: true, report,
    });
  });

  it("sends calculated figures and removes unsupported numbers from the report", async () => {
    const metrics = validateAnalysis(readAnalysisForm(form()), event, now).metrics;
    const result = await generateAnalysis(metrics, "synthetic", async (_url, options) => {
      assert.match(JSON.parse(String(options?.body)).contents[0].parts[0].text, /"attendanceRatePercent":88.9/);
      return response(JSON.stringify({ ...report, revenue: "Each attendee brought in $15.43. Profit was 30%." }));
    });
    assert.ok(result.ok);
    assert.equal(result.report.revenue, "Each attendee brought in $15.43.");
  });

  it("rejects malformed or incomplete reports", async () => {
    for (const text of ["not json", JSON.stringify({ ...report, revenue: "" }),
      JSON.stringify({ ...report, recommendations: "" }), JSON.stringify({ summary: "Only a summary" })]) {
      assert.deepEqual(await generateAnalysis({}, "synthetic", async () => response(text)), { ok: false, reason: "empty" });
    }
  });

  it("handles configuration, rate limits, malformed responses and network errors", async () => {
    assert.deepEqual(await generateAnalysis({}, undefined), { ok: false, reason: "configuration" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => new Response(null, { status: 429 })), { ok: false, reason: "rate-limit" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [null] } }] })), { ok: false, reason: "empty" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => { throw new Error("offline"); }), { ok: false, reason: "unavailable" });
  });
});
