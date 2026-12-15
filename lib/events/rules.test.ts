import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readEventForm, sortEvents, validateEvent, type EventInput } from "./rules.ts";

const valid: EventInput = {
  name: "Summit", date: "2028-02-29", time: "09:30", location: "Online",
  description: "", attendance: "",
};

describe("event validation", () => {
  it("accepts valid details and optional values", () => {
    assert.deepEqual(validateEvent(valid), {});
    assert.deepEqual(validateEvent({ ...valid, attendance: "0" }), {});
  });

  it("rejects missing and malformed required fields", () => {
    const errors = validateEvent({ ...valid, name: "", location: "", date: "2027-02-29", time: "24:00" });
    assert.deepEqual(Object.keys(errors).sort(), ["date", "location", "name", "time"]);
  });

  it("rejects invalid attendance and overlong text", () => {
    for (const attendance of ["-1", "1.5", "2147483648", "1e2"]) {
      assert.ok(validateEvent({ ...valid, attendance }).attendance);
    }
    assert.ok(validateEvent({ ...valid, description: "x".repeat(5001) }).description);
  });

  it("reads and trims submitted fields", () => {
    const form = new FormData();
    form.set("name", "  Summit  ");
    assert.equal(readEventForm(form).name, "Summit");
    assert.equal(readEventForm(form).attendance, "");
  });
});

it("orders upcoming events chronologically before past events without mutating input", () => {
  const events = [
    { event_date: "2026-01-01", event_time: "09:00" },
    { event_date: "2026-03-01", event_time: "12:00" },
    { event_date: "2026-03-01", event_time: "08:00" },
  ];
  assert.deepEqual(sortEvents(events, "2026-02-01"), [events[2], events[1], events[0]]);
  assert.equal(events[0].event_date, "2026-01-01");
});
