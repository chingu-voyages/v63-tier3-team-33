import { it } from "node:test";
import assert from "node:assert/strict";
import { calculatePerformance, removeUnsupportedNumbers } from "./performance.ts";

const metrics = { attendance: 80, expectedAttendance: 100, ticketsSold: 90, capacity: 120, revenue: 1234.5, currency: "USD", age18to24: 20 };

it("calculates performance from submitted numbers", () => {
  assert.deepEqual(calculatePerformance(metrics), {
    attendanceRatePercent: 88.9, percentOfExpectedAttendance: 80, attendanceVersusExpected: -20,
    percentOfCapacitySold: 75, noShows: 10, unsoldTickets: 30, revenuePerAttendee: 15.43,
  });
});

it("omits figures with missing or zero inputs but keeps real zeros", () => {
  const values = (input: object) => Object.values(calculatePerformance(input)).filter((value) => value !== undefined);
  assert.deepEqual(values({}), []);
  assert.deepEqual(values({ attendance: 0, revenue: 50, ticketsSold: 0 }), [0]);
  assert.deepEqual(values({ attendance: 0, ticketsSold: 10, expectedAttendance: 5 }), [0, 0, -5, 10]);
  assert.deepEqual(values({ attendance: 12, ticketsSold: 10 }), [120]);
});

it("keeps supported numbers and removes sentences with unsupported ones", () => {
  for (const text of ["Attendance was 80, or 88.9% of tickets sold.", "About 89 percent attended.", "It fell 20 short of 100.",
    "Revenue was $1,234.50, or $15.43 each.", "Guests aged 18–24, 25 to 34 and 55 and over.",
    "Reach 18-24s and under 18s.", "No figures here."]) {
    assert.equal(removeUnsupportedNumbers(text, metrics), text);
  }
  assert.equal(removeUnsupportedNumbers("Good turnout. Profit rose 42%. Sales reached 90.", metrics), "Good turnout. Sales reached 90.");
  assert.equal(removeUnsupportedNumbers("Attendance was 90%.\nTry again.", metrics), "Try again.");
  assert.match(removeUnsupportedNumbers("Costs were $500.", metrics), /removed/);
});
