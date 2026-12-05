import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_EVENT_SETTINGS,
  EVENT_SETTINGS_MESSAGES,
  currencyForTimeZone,
  normalisePrice,
  readEventSettingsForm,
  timeZoneOffset,
  timeZoneOptions,
  validateEventSettings,
} from "./event-settings-rules.ts";

const valid = { ...DEFAULT_EVENT_SETTINGS, timezone: "Africa/Lagos", currency: "NGN" };
const JANUARY = new Date("2026-01-15T12:00:00Z");

describe("readEventSettingsForm", () => {
  it("reads several categories and treats missing checkboxes as off", () => {
    const data = new FormData();
    data.append("categories", "conference");
    data.append("categories", "webinar");
    data.append("categories", "webinar");
    data.set("emailNotifications", "on");
    data.set("currency", "NGN");

    const input = readEventSettingsForm(data);
    assert.deepEqual(input.categories, ["conference", "webinar"]);
    assert.equal(input.emailNotifications, true);
    assert.equal(input.eventReminders, false);
    assert.equal(input.qrCheckIn, false);
    assert.equal(input.defaultTicketPrice, "0.00");
  });

  it("keeps SMS off while SMS isn't available, even if it was sent", () => {
    const data = new FormData();
    data.set("smsNotifications", "on");
    assert.equal(readEventSettingsForm(data).smsNotifications, false);
  });
});

describe("normalisePrice", () => {
  it("fills in an empty price and adds decimals", () => {
    assert.equal(normalisePrice(""), "0.00");
    assert.equal(normalisePrice(" 25 "), "25.00");
    assert.equal(normalisePrice("19.5"), "19.50");
  });

  it("leaves invalid input as typed", () => {
    assert.equal(normalisePrice("-5"), "-5");
    assert.equal(normalisePrice("abc"), "abc");
  });
});

describe("validateEventSettings", () => {
  it("accepts valid settings", () => {
    assert.deepEqual(validateEventSettings(valid), {});
  });

  it("needs at least one known category", () => {
    assert.equal(validateEventSettings({ ...valid, categories: [] }).categories, EVENT_SETTINGS_MESSAGES.categoriesMissing);
    assert.equal(validateEventSettings({ ...valid, categories: ["party"] }).categories, EVENT_SETTINGS_MESSAGES.categoriesMissing);
  });

  it("rejects negative, over-precise or oversized prices", () => {
    for (const price of ["-5", "1.234", "abc", "1234567890"]) {
      assert.equal(validateEventSettings({ ...valid, defaultTicketPrice: price }).defaultTicketPrice, EVENT_SETTINGS_MESSAGES.priceInvalid);
    }
  });

  it("rejects an unknown currency, timezone or registration mode", () => {
    const errors = validateEventSettings({ ...valid, currency: "XYZ", timezone: "Mars/Base", registration: "" });
    assert.deepEqual(Object.keys(errors).sort(), ["currency", "registration", "timezone"]);
  });

  it("accepts any real timezone, not only the listed ones", () => {
    assert.deepEqual(validateEventSettings({ ...valid, timezone: "Pacific/Auckland" }), {});
  });
});

describe("currencyForTimeZone", () => {
  it("guesses the currency from the timezone and falls back to USD", () => {
    assert.equal(currencyForTimeZone("Africa/Lagos"), "NGN");
    assert.equal(currencyForTimeZone("Europe/Berlin"), "EUR");
    assert.equal(currencyForTimeZone("Asia/Seoul"), "USD");
  });
});

describe("timeZoneOptions", () => {
  it("labels zones with their offset", () => {
    assert.equal(timeZoneOffset("Africa/Lagos", JANUARY), "GMT+01:00");
    assert.equal(timeZoneOffset("UTC", JANUARY), "GMT+00:00");
    const lagos = timeZoneOptions("Africa/Lagos", JANUARY).find((zone) => zone.value === "Africa/Lagos");
    assert.equal(lagos?.label, "(GMT+01:00) West Africa Time (Lagos)");
  });

  it("adds a selected zone that isn't listed, sorted by offset", () => {
    const options = timeZoneOptions("Pacific/Auckland", JANUARY);
    assert.equal(options.at(-1)?.value, "Pacific/Auckland");
    assert.equal(options[0].value, "America/Los_Angeles");
  });
});
