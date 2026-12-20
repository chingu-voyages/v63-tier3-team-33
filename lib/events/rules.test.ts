import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EVENT_CATEGORIES } from "../onboarding/event-settings-rules.ts";
import { DEFAULT_CATEGORY, EMPTY_EVENT, readEventForm, sortEvents, validateEvent, type EventInput } from "./rules.ts";

const valid: EventInput = {
  name: "Summit", date: "2028-02-29", time: "09:30", location: "Online",
  description: "", attendance: "", category: "conference", placeName: "", latitude: "", longitude: "",
};

describe("event validation", () => {
  it("accepts valid details and optional values", () => {
    assert.deepEqual(validateEvent(valid), {});
    assert.deepEqual(validateEvent({ ...valid, attendance: "0" }), {});
  });

  it("accepts every event type and rejects unknown or missing ones", () => {
    for (const category of EVENT_CATEGORIES.map((item) => item.value)) {
      assert.deepEqual(validateEvent({ ...valid, category }), {});
    }
    for (const category of ["", "party", "Conference"]) {
      assert.deepEqual(Object.keys(validateEvent({ ...valid, category })), ["category"]);
    }
  });

  it("starts a new event as other, without a city", () => {
    assert.equal(EMPTY_EVENT.category, DEFAULT_CATEGORY);
    assert.equal(DEFAULT_CATEGORY, "other");
    assert.equal(EMPTY_EVENT.placeName, "");
  });

  it("accepts a picked city and rejects a partial one", () => {
    assert.deepEqual(validateEvent({ ...valid, placeName: "Lagos, Nigeria", latitude: "6.45407", longitude: "3.39467" }), {});
    assert.deepEqual(Object.keys(validateEvent({ ...valid, placeName: "Lagos" })), ["placeName"]);
    assert.deepEqual(Object.keys(validateEvent({ ...valid, latitude: "6", longitude: "3" })), ["placeName"]);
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
    form.set("category", " workshop ");
    assert.equal(readEventForm(form).name, "Summit");
    assert.equal(readEventForm(form).attendance, "");
    assert.equal(readEventForm(form).category, "workshop");
    assert.equal(readEventForm(new FormData()).category, "");
    form.set("placeName", " Lagos, Nigeria ");
    form.set("latitude", " 6.45 ");
    assert.equal(readEventForm(form).placeName, "Lagos, Nigeria");
    assert.equal(readEventForm(form).latitude, "6.45");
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
