import { it } from "node:test";
import assert from "node:assert/strict";
import { totalTurnout, turnoutByEvent } from "./stats.ts";

const at = "2026-12-01T12:00:00Z";

it("counts attendee lists and falls back to entered totals", () => {
  const turnout = turnoutByEvent(
    [{ event_id: "a", checked_in_at: at }, { event_id: "a", checked_in_at: null }],
    [{ id: "a", registrations: 90, attendance: 80 }, { id: "b", registrations: 10, attendance: 8 }, { id: "c", registrations: 5, attendance: null }],
  );
  assert.deepEqual(turnout, {
    a: { registrations: 2, checkIns: 1 }, b: { registrations: 10, checkIns: 8 }, c: { registrations: 5, checkIns: null },
  });
  // The rate leaves out events without a known attendance.
  assert.deepEqual(totalTurnout(turnout), { registrations: 17, checkIns: 9, rate: 75 });
});

it("has no rate without registrations", () => {
  assert.deepEqual(totalTurnout({}), { registrations: 0, checkIns: 0, rate: null });
});
