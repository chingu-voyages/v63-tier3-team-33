// Run with `npm test`. See auth/rules.test.ts for how the runner is set up.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SPELLING,
  canonicalLocale,
  currencyForRegion,
  defaultCurrency,
  localeRegion,
  localizeMessages,
  localizeSpelling,
  preferredLocale,
  resolveLocale,
  spellingForLocale,
} from "./rules.ts";

describe("preferredLocale", () => {
  it("picks the highest-quality language from Accept-Language", () => {
    assert.equal(preferredLocale("en-GB,en;q=0.9,fr;q=0.8"), "en-GB");
    assert.equal(preferredLocale("fr;q=0.5, en-us;q=0.9"), "en-US");
  });

  it("keeps header order for equal quality and skips wildcards, q=0 and junk", () => {
    assert.equal(preferredLocale("de-DE, en-US"), "de-DE");
    assert.equal(preferredLocale("*, en-CA;q=0.8"), "en-CA");
    assert.equal(preferredLocale("en-US;q=0, en-GB;q=0.4"), "en-GB");
    assert.equal(preferredLocale("not a locale!!, en-AU;q=0.3"), "en-AU");
  });

  it("is undefined without a usable header", () => {
    assert.equal(preferredLocale(null), undefined);
    assert.equal(preferredLocale(""), undefined);
    assert.equal(preferredLocale("*"), undefined);
  });
});

describe("localeRegion", () => {
  it("uses the region the tag names", () => {
    assert.deepEqual(localeRegion("en-NG"), { region: "NG", explicit: true });
  });

  it("guesses the likeliest region for a bare language", () => {
    assert.deepEqual(localeRegion("en"), { region: "US", explicit: false });
    assert.deepEqual(localeRegion("ja"), { region: "JP", explicit: false });
  });

  it("is empty for missing or invalid tags", () => {
    assert.deepEqual(localeRegion(undefined), { explicit: false });
    assert.equal(canonicalLocale("??"), undefined);
  });
});

describe("spellingForLocale", () => {
  it("uses American spelling in the US, its territories and -ize countries", () => {
    for (const locale of ["en-US", "es-US", "en", "en-PR", "en-CA", "fr-CA"]) {
      assert.equal(spellingForLocale(locale), "american", locale);
    }
  });

  it("uses British spelling elsewhere", () => {
    for (const locale of ["en-GB", "en-AU", "en-NG", "en-IN", "en-IE", "de-DE", "fr"]) {
      assert.equal(spellingForLocale(locale), "british", locale);
    }
  });

  it("falls back to the default when the locale is unknown", () => {
    assert.equal(spellingForLocale(undefined), DEFAULT_SPELLING);
  });
});

describe("localizeSpelling", () => {
  it("spells organisation for the reader, keeping capitals and suffixes", () => {
    const text = "Organisation Setup: tell us about your organisations and organisational goals.";
    assert.equal(localizeSpelling(text, "american"), "Organization Setup: tell us about your organizations and organizational goals.");
    assert.equal(localizeSpelling(localizeSpelling(text, "american"), "british"), text);
  });

  it("leaves other words and URLs alone", () => {
    const text = "Organizer view · https://www.yourorganization.com · reorganise";
    assert.equal(localizeSpelling(text, "british"), text);
  });

  it("localizes every message in an errors object", () => {
    assert.deepEqual(
      localizeMessages({ name: "Enter your organisation's name.", website: undefined }, "american"),
      { name: "Enter your organization's name.", website: undefined },
    );
  });
});

describe("currencyForRegion", () => {
  it("maps regions to supported currencies only", () => {
    assert.equal(currencyForRegion("GB"), "GBP");
    assert.equal(currencyForRegion("DE"), "EUR");
    assert.equal(currencyForRegion("NG"), "NGN");
    assert.equal(currencyForRegion("BR"), undefined);
    assert.equal(currencyForRegion(undefined), undefined);
  });
});

describe("defaultCurrency", () => {
  it("prefers the region the locale names", () => {
    assert.equal(defaultCurrency({ locale: "en-GB", timeZone: "America/New_York" }), "GBP");
    assert.equal(defaultCurrency({ locale: "en-NG", timeZone: null }), "NGN");
  });

  it("uses the timezone when the locale names no region", () => {
    assert.equal(defaultCurrency({ locale: "en", timeZone: "Africa/Lagos" }), "NGN");
    assert.equal(defaultCurrency({ locale: "en-BR", timeZone: "Europe/Berlin" }), "EUR");
  });

  it("falls back to the language's likeliest region, then USD", () => {
    assert.equal(defaultCurrency({ locale: "de", timeZone: "Asia/Seoul" }), "EUR");
    assert.equal(defaultCurrency({ locale: "en", timeZone: "Asia/Seoul" }), "USD");
    assert.equal(defaultCurrency({}), "USD");
  });
});

describe("resolveLocale", () => {
  it("returns the locale and spelling for a request", () => {
    assert.deepEqual(resolveLocale("en-US,en;q=0.9"), { locale: "en-US", spelling: "american" });
    assert.deepEqual(resolveLocale("en-GB"), { locale: "en-GB", spelling: "british" });
    assert.deepEqual(resolveLocale(null), { locale: undefined, spelling: DEFAULT_SPELLING });
  });
});
