import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateAnalysis, isAnalysisReport, isSavedReport, type AnalysisReport } from "./gemini.ts";
import { isAnalysisMetrics, readAnalysisForm, validateAnalysis } from "./rules.ts";
import { GEMINI_MODELS, generateStructuredContent } from "./gemini-client.ts";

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
  const recommendations = {
    attendance: [
      "Send a reminder the day before, since 90 tickets sold but 80 attended.",
      "Aim for the 100 expected guests with a waitlist for no-show seats.",
    ],
    revenue: [
      "Offer an early-bird price to sell more of the 120 seats.",
      "Add a sponsor slot to build on USD 1,234.50 in revenue.",
    ],
    targeting: [
      "Promote to 18–24 year-olds, your 20 recorded attendees.",
      "Ask the 50 engaged attendees to share the next event with friends.",
    ],
  };
  const report: AnalysisReport = {
    summary: "Overall performance.",
    strengths: "Evidence of strengths.",
    improvements: "Areas for improvement.",
    attendance: "Attendance assessment.",
    demographics: "Demographics assessment.",
    revenue: "Revenue assessment.",
    engagement: "Engagement assessment.",
    recommendations,
  };
  const response = (text: string) => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }],
  });
  const replying = (value: unknown): typeof fetch => async () => response(JSON.stringify(value));

  it("requests all report sections and grouped recommendations using only supplied aggregates", async () => {
    const request: typeof fetch = async (url, options) => {
      assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
      assert.equal(new Headers(options?.headers).get("x-goog-api-key"), "synthetic-key");
      assert.equal(options?.cache, "no-store");
      assert.equal(typeof options?.body, "string");
      const payload = JSON.parse(String(options?.body));
      const prompt: string = payload.contents[0].parts[0].text;
      assert.match(prompt, /strengths.*improvement.*attendance.*demographics.*revenue.*engagement/i);
      assert.match(prompt, /recommendations.*attendance.*revenue.*targeting/i);
      assert.match(prompt, /only the supplied data/i);
      assert.match(prompt, /two to four/i);
      assert.match(prompt, /quote that figure exactly/i);
      assert.deepEqual(JSON.parse(prompt.split("\n").at(-1) ?? ""), {
        attendance: 80, capacity: 120, ticketsSold: 90, revenue: 1234.5,
        currency: "USD", engagedAttendees: 50, age18to24: 20, expectedAttendance: 100,
      });
      const schema = payload.generationConfig.responseJsonSchema;
      assert.equal(payload.generationConfig.responseMimeType, "application/json");
      assert.deepEqual(schema.required,
        ["summary", "strengths", "improvements", "attendance", "demographics", "revenue", "engagement", "recommendations"]);
      assert.deepEqual(schema.properties.recommendations.required, ["attendance", "revenue", "targeting"]);
      assert.equal(schema.properties.recommendations.properties.revenue.type, "array");
      assert.equal(schema.properties.recommendations.properties.revenue.minItems, 2);
      assert.equal(schema.properties.recommendations.properties.revenue.maxItems, 4);
      assert.ok(!JSON.stringify(payload).includes("2026-01-15"));
      return response(JSON.stringify(report));
    };
    const metrics = validateAnalysis(readAnalysisForm(form()), event, now).metrics;
    assert.deepEqual(await generateAnalysis(metrics, "synthetic-key", request), { ok: true, report });
  });

  it("reports missing metrics and drops recommendations that need them, without treating zero as missing", async () => {
    assert.deepEqual(await generateAnalysis({ ticketsSold: 5 }, "synthetic", replying(report)), {
      ok: true,
      report: {
        ...report,
        attendance: "Actual attendance was not provided.",
        demographics: "Demographic data was not provided.",
        revenue: "Revenue data was not provided.",
        engagement: "Engagement data was not provided.",
        recommendations: { attendance: [], revenue: [], targeting: [] },
      },
    });
    const zeros = { attendance: ["Only 0 people came, so send reminders.", "Follow up on the 0 attendees."] };
    const zeroReport = { ...report, recommendations: { attendance: zeros.attendance, revenue: zeros.attendance, targeting: zeros.attendance } };
    assert.deepEqual(await generateAnalysis({ attendance: 0, age18to24: 0, revenue: 0, engagedAttendees: 0 }, "synthetic", replying(zeroReport)), {
      ok: true, report: zeroReport,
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

  it("removes unsupported numbers from recommended actions", async () => {
    const groups = { ...recommendations, attendance: ["80 people attended. Expect a 30% lift.", "Remind the 80 attendees."] };
    const result = await generateAnalysis({ attendance: 80 }, "synthetic", replying({ ...report, recommendations: groups }));
    assert.ok(result.ok);
    assert.deepEqual(result.report.recommendations.attendance, ["80 people attended.", "Remind the 80 attendees."]);
    const invalid = { ...groups, attendance: ["80 attendees and a 30% lift.", "Remind the 80 attendees."] };
    assert.deepEqual(await generateAnalysis({ attendance: 80 }, "synthetic", replying({ ...report, recommendations: invalid })),
      { ok: false, reason: "empty" });
  });

  it("trims recommended actions", async () => {
    const padded = { ...report, recommendations: { ...recommendations, revenue: ["  Add a sponsor slot to the 10 USD.  ", " Build on 10 with partners. "] } };
    const result = await generateAnalysis({ revenue: 10, currency: "USD" }, "synthetic", replying(padded));
    assert.deepEqual(result.ok && result.report.recommendations.revenue, ["Add a sponsor slot to the 10 USD.", "Build on 10 with partners."]);
  });

  describe("recommendations that don't quote a submitted figure", () => {
    // Includes the figures the default recommendations quote, so only the group under test changes.
    const metrics = {
      attendance: 80, ticketsSold: 1500, capacity: 120, revenue: 1234.5, currency: "GBP",
      engagedAttendees: 50, age18to24: 24, age25to34: 20, expectedAttendance: 100,
    };
    const withGroups = (groups: Partial<typeof recommendations>) =>
      replying({ ...report, recommendations: { ...recommendations, attendance: [
        "Send a reminder to the 1,500 ticket buyers.", "Aim for the 100 expected guests.",
      ], ...groups } });
    const generate = (groups: Partial<typeof recommendations>) => generateAnalysis(metrics, "synthetic", withGroups(groups));

    it("drops generic actions and keeps the ones that quote a figure", async () => {
      const result = await generate({
        attendance: ["Only 80 people attended.", "Use social media to build excitement.", "1,500 tickets sold, so remind buyers."],
      });
      assert.deepEqual(result.ok && result.report.recommendations.attendance, ["Only 80 people attended.", "1,500 tickets sold, so remind buyers."]);
    });

    it("matches figures written with currency symbols, commas and decimals", async () => {
      const result = await generate({ revenue: ["Build on £1,234.50 with sponsors.", "Revenue of 1234.5 GBP could grow with VIP tickets."] });
      assert.equal(result.ok && result.report.recommendations.revenue.length, 2);
    });

    it("doesn't count age-group labels or numbers that aren't in the data", async () => {
      // 24 is a submitted figure here, but "18–24" is only a label.
      assert.deepEqual(await generate({ targeting: ["Promote to 18–24 year-olds.", "Grow the 18 to 24 crowd, plus 25-34s, 55+ guests and under 18s."] }),
        { ok: false, reason: "empty" });
      assert.deepEqual(await generate({ attendance: ["Only 80 people attended.", "Aim for 500 next time."] }),
        { ok: false, reason: "empty" });
      const result = await generate({ targeting: ["Your 24 guests aged 18–24 are your core.", "Market to 18-24s, who made up 24 attendees."] });
      assert.equal(result.ok && result.report.recommendations.targeting.length, 2);
    });

    it("fails when fewer than two actions in a group quote a figure", async () => {
      assert.deepEqual(await generate({ revenue: ["Build on £1,234.50 with sponsors.", "Try a merch stand."] }), { ok: false, reason: "empty" });
    });

    it("removes unsupported figures before deciding whether actions are grounded", async () => {
      const result = await generate({ attendance: [
        "80 people attended. Aim for 500 next time.",
        "Follow up with the 80 attendees.",
      ] });
      assert.deepEqual(result.ok && result.report.recommendations.attendance,
        ["80 people attended.", "Follow up with the 80 attendees."]);
      assert.deepEqual(await generate({ attendance: ["80 attended and 500 did not.", "Follow up with 80 attendees."] }),
        { ok: false, reason: "empty" });
    });

    it("ignores groups whose data wasn't submitted", async () => {
      const result = await generateAnalysis({ attendance: 80 }, "synthetic",
        withGroups({ attendance: ["80 came.", "80 of them stayed."], revenue: ["Sell merch.", "Add sponsors."] }));
      assert.deepEqual(result.ok && result.report.recommendations, { attendance: ["80 came.", "80 of them stayed."], revenue: [], targeting: [] });
    });
  });

  it("rejects malformed or incomplete reports and recommendations", async () => {
    const withGroups = (groups: unknown) => ({ ...report, recommendations: groups });
    for (const value of [
      "not json", { ...report, revenue: "" }, { summary: "Only a summary" },
      withGroups("One paragraph."), withGroups(null), withGroups([]),
      withGroups({ attendance: ["A"], revenue: ["B"] }),
      withGroups({ ...recommendations, targeting: [] }),
      withGroups({ ...recommendations, targeting: ["Your 20 attendees aged 18–24 are a good start."] }),
      withGroups({ ...recommendations, revenue: ["A", "B", "C", "D", "E"] }),
      withGroups({ ...recommendations, attendance: [" "] }),
      withGroups({ ...recommendations, attendance: [42] }),
      withGroups({ ...recommendations, attendance: ["x".repeat(501)] }),
    ]) {
      const request: typeof fetch = async () => response(typeof value === "string" ? value : JSON.stringify(value));
      assert.deepEqual(await generateAnalysis({}, "synthetic", request), { ok: false, reason: "empty" }, JSON.stringify(value));
    }
  });

  it("handles configuration, rate limits, malformed responses and network errors", async () => {
    assert.deepEqual(await generateAnalysis({}, undefined), { ok: false, reason: "configuration" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => new Response(null, { status: 429 })), { ok: false, reason: "rate-limit" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [null] } }] })), { ok: false, reason: "empty" });
    assert.deepEqual(await generateAnalysis({}, "synthetic", async () => { throw new Error("offline"); }), { ok: false, reason: "unavailable" });
  });
});

describe("Gemini model fallback", () => {
  const ok = Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: '{"a":"b"}' }] } }] });
  const isAB = (value: unknown): value is { a: string } => !!value && typeof value === "object" && "a" in value;
  const modelsCalled = (statuses: (number | Response)[]) => {
    const models: string[] = [];
    const request: typeof fetch = async (url) => {
      models.push(String(url).match(/models\/([^:]+):/)?.[1] ?? "");
      const next = statuses[models.length - 1];
      return typeof next === "number" ? new Response(null, { status: next }) : next;
    };
    return { models, request };
  };

  const allModels = GEMINI_MODELS.map(({ name }) => name);

  it("tries the next model when the first is overloaded, rate limited or times out", async () => {
    for (const status of [503, 500, 429, 408]) {
      const { models, request } = modelsCalled([status, ok.clone()]);
      assert.deepEqual(await generateStructuredContent("p", ["a"], isAB, "key", request), { ok: true, value: { a: "b" } });
      assert.deepEqual(models, allModels);
    }
    const models: string[] = [];
    const timesOutFirst: typeof fetch = async (url) => {
      models.push(String(url));
      if (models.length === 1) throw new DOMException("timed out", "TimeoutError");
      return ok.clone();
    };
    assert.deepEqual(await generateStructuredContent("p", ["a"], isAB, "key", timesOutFirst), { ok: true, value: { a: "b" } });
    assert.equal(models.length, 2);
  });

  it("doesn't fall back on a request the model rejected", async () => {
    const badRequest = modelsCalled([400]);
    assert.deepEqual(await generateStructuredContent("p", ["a"], isAB, "key", badRequest.request), { ok: false, reason: "unavailable" });
    assert.deepEqual(badRequest.models, allModels.slice(0, 1));
  });

  it("reports the last model's failure when every model is busy", async () => {
    assert.deepEqual(await generateStructuredContent("p", ["a"], isAB, "key", modelsCalled([503, 429]).request), { ok: false, reason: "rate-limit" });
    assert.deepEqual(await generateStructuredContent("p", ["a"], isAB, "key", modelsCalled([429, 503]).request), { ok: false, reason: "unavailable" });
  });
});

describe("saved reports", () => {
  const text = {
    summary: "S", strengths: "S", improvements: "I", attendance: "A",
    demographics: "D", revenue: "R", engagement: "E",
  };

  it("loads reports saved before grouped recommendations, and groups left empty for missing data", () => {
    assert.ok(isSavedReport({ ...text, recommendations: "One paragraph from an older report." }));
    assert.ok(isSavedReport({ ...text, recommendations: { attendance: ["A"], revenue: [], targeting: [] } }));
  });

  it("rejects saved reports with missing or malformed recommendations", () => {
    for (const recommendations of [undefined, "", { attendance: ["A"] }, { attendance: "A", revenue: [], targeting: [] }]) {
      assert.equal(isSavedReport({ ...text, recommendations }), false, JSON.stringify(recommendations));
    }
    assert.equal(isAnalysisReport({ ...text, recommendations: { attendance: ["A"], revenue: [], targeting: [] } }), false);
  });
});
