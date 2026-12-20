import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanPlaceQuery, parsePlaces, placeSearchUrl, readPlace } from "./places.ts";

describe("place search", () => {
  it("only sends searches of a sensible length", () => {
    assert.equal(cleanPlaceQuery("  Lagos   Island "), "Lagos Island");
    assert.equal(cleanPlaceQuery(" a "), null);
    assert.equal(cleanPlaceQuery("x".repeat(101)), null);
  });

  it("builds an encoded Open-Meteo URL", () => {
    const url = new URL(placeSearchUrl("São Paulo, BR"));
    assert.equal(url.origin + url.pathname, "https://geocoding-api.open-meteo.com/v1/search");
    assert.equal(url.searchParams.get("name"), "São Paulo, BR");
    assert.equal(url.searchParams.get("count"), "8");
  });

  it("labels places and drops malformed or duplicate results", () => {
    const places = parsePlaces({ results: [
      { name: "Lagos", admin1: "Lagos", country: "Nigeria", latitude: 6.45407, longitude: 3.39467 },
      { name: "Lagos", admin1: "Lagos", country: "Nigeria", latitude: 6.5, longitude: 3.4 },
      { name: "Lagos", admin1: "Faro", country: "Portugal", latitude: 37.10202, longitude: -8.67422 },
      { name: "Nowhere", latitude: 95, longitude: 0 },
      { name: "", latitude: 1, longitude: 1 },
      { name: "Text", latitude: "1", longitude: 1 },
      null,
    ] });
    assert.deepEqual(places, [
      { name: "Lagos, Nigeria", latitude: 6.45407, longitude: 3.39467 },
      { name: "Lagos, Faro, Portugal", latitude: 37.10202, longitude: -8.67422 },
    ]);
  });

  it("treats a response without results as no places", () => {
    for (const body of [null, "text", {}, { results: "x" }, { generationtime_ms: 0.04 }]) assert.deepEqual(parsePlaces(body), []);
  });
});

describe("event city field", () => {
  it("accepts no city or a complete one", () => {
    assert.deepEqual(readPlace("", "", ""), { place: null, valid: true });
    assert.deepEqual(readPlace("Lagos, Nigeria", "6.45407", "3.39467"),
      { place: { name: "Lagos, Nigeria", latitude: 6.45407, longitude: 3.39467 }, valid: true });
  });

  it("rejects partial or impossible cities", () => {
    for (const [name, lat, lon] of [["Lagos", "", ""], ["", "6", "3"], ["Lagos", "91", "3"], ["Lagos", "6", "181"],
      ["Lagos", "abc", "3"], ["Lagos", " ", "3"], ["x".repeat(201), "6", "3"]]) {
      assert.equal(readPlace(name, lat, lon).valid, false, `${name} ${lat} ${lon}`);
    }
  });
});
