import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { categoriesIn, distanceKm, eventCategoryLabel, filterEvents, formatDistance, hasFilters, isGuestEvent, NO_FILTERS } from "./browse.ts";

const lagos = { name: "Lagos, Nigeria", latitude: 6.45407, longitude: 3.39467 };
const ibadan = { latitude: 7.37756, longitude: 3.90591 };
const accra = { latitude: 5.55602, longitude: -0.1969 };
const events = [
  { id: "1", location: "Lagos Hall", category: "workshop", place_name: "Lagos, Nigeria", ...lagos },
  { id: "2", location: "  Online (Lagos time)  ", category: "webinar", place_name: null, latitude: null, longitude: null },
  { id: "3", location: "Accra Centre", category: "workshop", place_name: "Accra, Ghana", ...accra },
  { id: "4", location: "Dugbe Hall", category: "other", place_name: "Ibadan, Oyo, Nigeria", ...ibadan },
];
const ids = (list: { id: string }[]) => list.map((event) => event.id);

describe("guest event filters", () => {
  it("shows every event when no filter is set", () => {
    assert.deepEqual(ids(filterEvents(events, NO_FILTERS)), ["1", "2", "3", "4"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, text: "   " })), ["1", "2", "3", "4"]);
  });

  it("matches location or city text ignoring case and surrounding spaces", () => {
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, text: "  LAGOS " })), ["1", "2"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, text: "ibadan" })), ["4"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, text: "ghana" })), ["3"]);
  });

  it("finds events in a city, then within a distance, nearest first", () => {
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, near: { place: lagos, km: 0 } })), ["1"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, near: { place: lagos, km: 250 } })), ["1", "4"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, near: { place: { name: "Ibadan", ...ibadan }, km: 500 } })), ["4", "1", "3"]);
  });

  it("never places events without a city on the map", () => {
    assert.ok(!ids(filterEvents(events, { ...NO_FILTERS, near: { place: lagos, km: 500 } })).includes("2"));
  });

  it("combines text, distance and type", () => {
    assert.deepEqual(ids(filterEvents(events, { text: "hall", near: { place: lagos, km: 250 }, category: "other" })), ["4"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, category: "workshop" })), ["1", "3"]);
    assert.deepEqual(ids(filterEvents(events, { ...NO_FILTERS, category: "seminar" })), []);
  });

  it("does not change the list it is given", () => {
    const copy = structuredClone(events);
    filterEvents(events, { text: "a", near: { place: lagos, km: 500 }, category: "workshop" });
    assert.deepEqual(events, copy);
  });

  it("knows when a filter is active", () => {
    assert.equal(hasFilters(NO_FILTERS), false);
    assert.equal(hasFilters({ ...NO_FILTERS, text: "  " }), false);
    assert.equal(hasFilters({ ...NO_FILTERS, text: "a" }), true);
    assert.equal(hasFilters({ ...NO_FILTERS, category: "other" }), true);
    assert.equal(hasFilters({ ...NO_FILTERS, near: { place: lagos, km: 50 } }), true);
  });
});

describe("distance", () => {
  it("measures great-circle distance in kilometres", () => {
    assert.equal(distanceKm(lagos, lagos), 0);
    // Lagos to Ibadan is about 120 km; Lagos to Accra about 400 km.
    assert.ok(Math.abs(distanceKm(lagos, ibadan) - 119) < 5);
    assert.ok(Math.abs(distanceKm(lagos, accra) - 400) < 10);
  });

  it("formats distances for people", () => {
    assert.equal(formatDistance(0.4), "Under 1 km away");
    assert.equal(formatDistance(1234.4), "1,234 km away");
  });
});

describe("event types", () => {
  it("lists only the types present, in the organizer order", () => {
    assert.deepEqual(categoriesIn(events).map((category) => category.value), ["workshop", "webinar", "other"]);
    assert.deepEqual(categoriesIn([]), []);
  });

  it("labels known types and falls back to Other", () => {
    assert.equal(eventCategoryLabel("trade_show"), "Trade Show");
    assert.equal(eventCategoryLabel("something-else"), "Other");
  });
});

describe("guest event rows", () => {
  const row = {
    id: "b1", name: "Summit", event_date: "2027-01-02", event_time: "09:00:00", location: "Hall",
    description: null, category: "workshop", place_name: "Lagos, Nigeria", latitude: 6.4, longitude: 3.4,
    organiser: "Brightside", registered: false, open_registration: true,
  };

  it("accepts rows with or without a city or description", () => {
    assert.equal(isGuestEvent(row), true);
    assert.equal(isGuestEvent({ ...row, description: "About", place_name: null, latitude: null, longitude: null }), true);
  });

  it("rejects malformed rows", () => {
    for (const invalid of [null, "text", { ...row, id: 1 }, { ...row, category: null }, { ...row, description: 5 },
      { ...row, latitude: 91 }, { ...row, longitude: "3" }, { ...row, place_name: null }, { ...row, latitude: null },
      { ...row, registered: "yes" }, { ...row, open_registration: undefined }, { ...row, organiser: null }]) {
      assert.equal(isGuestEvent(invalid), false, JSON.stringify(invalid));
    }
  });
});
