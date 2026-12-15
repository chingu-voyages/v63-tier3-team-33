import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { attendanceRate, buildComparison, isCompleted, readComparisonForm, validateComparison } from "./rules.ts";

const event = { event_date: "2026-01-15", event_time: "18:00:00" };
const now = new Date("2026-01-16T12:00:00Z");
const input = { endedAt: "2026-01-16T03:00", startOffset: "-05:00", registrations: "100", attendance: "80" };

describe("comparison data", () => {
  it("reads submitted data and permits missing or zero counts", () => {
    const form = new FormData();
    for (const [key, value] of Object.entries({ ...input, registrations: "0", attendance: "" })) form.set(key, ` ${value} `);
    const { errors, values } = validateComparison(readComparisonForm(form), event, now);
    assert.deepEqual(errors, {});
    assert.equal(values.registrations, 0);
    assert.equal(values.attendance, null);
    assert.equal(isCompleted(values, event, now), true);
  });

  it("rejects invalid counts, offsets and end times before the start or in the future", () => {
    const result = validateComparison({ ...input, endedAt: "2026-01-17T00:00", startOffset: "+14:30",
      registrations: "-1", attendance: "1.5" }, event, now);
    assert.ok(result.errors.endedAt && result.errors.startOffset && result.errors.registrations && result.errors.attendance);
    assert.ok(validateComparison({ ...input, endedAt: "2026-01-15T22:59" }, event, now).errors.endedAt);
    assert.ok(validateComparison({ ...input, endedAt: "2026-01-15T23:00" },
      { ...event, event_time: "18:00:30" }, now).errors.endedAt);
    assert.equal(isCompleted({ endedAt: "2026-01-16T03:00", startOffset: "-05:00", registrations: 2, attendance: 1 },
      { ...event, event_date: "2026-01-17" }, now), false);
  });

  it("calculates attendance against registrations without inventing missing or zero-denominator rates", () => {
    assert.equal(attendanceRate(80, 100), "80%");
    assert.equal(attendanceRate(1, 3), "33.3%");
    assert.equal(attendanceRate(0, 10), "0%");
    assert.equal(attendanceRate(15, 10), "150%");
    for (const [attendance, registrations] of [[0, 0], [null, 100], [10, null], [NaN, 10], [10, Infinity]] as const) {
      assert.equal(attendanceRate(attendance, registrations), "N/A");
    }
  });

  it("requires two distinct selected events and returns the four comparable metric rows", () => {
    const events = [
      { id: "one", name: "One", date: "2026-01-01", registrations: 100, attendance: 80, target: 120 },
      { id: "two", name: "Two", date: "2026-01-02", registrations: 0, attendance: 0, target: null },
      { id: "three", name: "Three", date: "2026-01-03", registrations: null, attendance: null, target: 0 },
    ];
    assert.equal(buildComparison(events, ["one", "one", "unknown"]), null);
    const result = buildComparison(events, ["one", "two", "three"]);
    assert.ok(result);
    assert.deepEqual(result.rows.map((row) => row.values), [
      ["100", "0", "N/A"], ["80", "0", "N/A"], ["80%", "N/A", "N/A"], ["120", "N/A", "0"],
    ]);
  });
});
