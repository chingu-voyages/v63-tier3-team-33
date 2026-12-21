/**
 * Pure localization rules: no network, cookies or framework imports, so they're
 * unit tested in rules.test.ts and safe to use on the server and in the browser.
 *
 * The app is written in English only. "Locale" here means the reader's language
 * tag (for example "en-US" or "en-GB"), read from the browser's Accept-Language
 * header on the server or `navigator.language` in the browser. It decides:
 *   - spelling: "organization" in the US (and a few -ize countries), "organisation" elsewhere;
 *   - the default currency offered when an organizer sets up event settings.
 */

// The ".ts" extension lets Node run the unit tests directly (see auth/rules.test.ts).
import { currencyForTimeZone, isCurrency } from "../onboarding/event-settings-rules.ts";

export type Spelling = "american" | "british";

/** Used when the locale is unknown. Matches how the app was originally written. */
export const DEFAULT_SPELLING: Spelling = "british";
export const FALLBACK_CURRENCY = "USD";

/**
 * Regions that spell it "organization". The US and its territories, plus
 * countries whose standard English follows US (-ize) spelling, including Canada.
 */
const AMERICAN_SPELLING_REGIONS = new Set(["US", "PR", "GU", "VI", "AS", "MP", "UM", "CA", "PH", "LR"]);

const EURO_REGIONS = ["AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE", "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK"];

/** Only currencies the app supports (see CURRENCIES in event-settings-rules.ts). */
const CURRENCY_BY_REGION: Record<string, string> = {
  US: "USD", PR: "USD", GU: "USD", VI: "USD", AS: "USD", MP: "USD", UM: "USD",
  GB: "GBP", NG: "NGN", CA: "CAD", AU: "AUD", GH: "GHS", KE: "KES", ZA: "ZAR", IN: "INR", JP: "JPY",
  ...Object.fromEntries(EURO_REGIONS.map((region) => [region, "EUR"])),
};

/** A canonical BCP 47 tag ("en-us" -> "en-US"), or undefined if it isn't one. */
export function canonicalLocale(tag: string | null | undefined): string | undefined {
  if (!tag || tag === "*") return undefined;
  try {
    return Intl.getCanonicalLocales(tag.trim())[0];
  } catch {
    return undefined;
  }
}

/**
 * The reader's most preferred locale from an Accept-Language header, such as
 * "en-GB,en;q=0.9,fr;q=0.8". Invalid entries and the "*" wildcard are skipped.
 */
export function preferredLocale(acceptLanguage: string | null | undefined): string | undefined {
  if (!acceptLanguage) return undefined;
  const ranked = acceptLanguage.split(",").map((part, index) => {
    const [tag, ...params] = part.trim().split(";");
    const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
    const quality = q ? Number(q.slice(2)) : 1;
    return { locale: canonicalLocale(tag), quality: Number.isFinite(quality) ? quality : 0, index };
  });
  return ranked
    .filter((entry) => entry.locale && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)[0]?.locale;
}

/**
 * The region of a locale. `explicit` is true when the tag names it ("en-GB");
 * otherwise it's the likeliest region for the language ("en" -> "US").
 */
export function localeRegion(locale: string | undefined): { region?: string; explicit: boolean } {
  const canonical = canonicalLocale(locale);
  if (!canonical) return { explicit: false };
  const tag = new Intl.Locale(canonical);
  if (tag.region) return { region: tag.region, explicit: true };
  return { region: tag.maximize().region, explicit: false };
}

export function spellingForLocale(locale: string | undefined): Spelling {
  const { region } = localeRegion(locale);
  if (!region) return DEFAULT_SPELLING;
  return AMERICAN_SPELLING_REGIONS.has(region) ? "american" : "british";
}

/**
 * Spells "organisation"/"organization" (and plurals, "organisational") the way
 * the reader expects, keeping capitalisation. Other text is untouched, so the
 * role name "organizer" and URLs like "yourorganization.com" stay as written.
 */
export function localizeSpelling(text: string, spelling: Spelling): string {
  const letter = spelling === "american" ? "z" : "s";
  return text.replace(/\b([Oo])rgani[sz](ations?|ational)\b/g, (_, first: string, rest: string) => `${first}rgani${letter}${rest}`);
}

/** Applies `localizeSpelling` to every message in a validation errors object. */
export function localizeMessages<T extends Partial<Record<string, string>>>(messages: T, spelling: Spelling): T {
  return Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [key, value === undefined ? value : localizeSpelling(value, spelling)]),
  ) as T;
}

export function currencyForRegion(region: string | undefined): string | undefined {
  const currency = region ? CURRENCY_BY_REGION[region] : undefined;
  return currency && isCurrency(currency) ? currency : undefined;
}

/**
 * The currency to preselect for a new organizer, best guess first:
 *   1. the region the locale names ("en-GB" -> GBP);
 *   2. the browser's timezone ("Africa/Lagos" -> NGN), which beats a guessed
 *      region because a plain "en" browser is used all over the world;
 *   3. the likeliest region for the language ("de" -> EUR);
 *   4. USD.
 */
export function defaultCurrency({ locale, timeZone }: { locale?: string; timeZone?: string | null }): string {
  const { region, explicit } = localeRegion(locale);
  if (explicit && currencyForRegion(region)) return currencyForRegion(region)!;
  const fromZone = timeZone ? currencyForTimeZone(timeZone) : undefined;
  if (fromZone && fromZone !== FALLBACK_CURRENCY) return fromZone;
  return currencyForRegion(region) ?? fromZone ?? FALLBACK_CURRENCY;
}

export type RequestLocale = { locale?: string; spelling: Spelling };

/** Everything the app needs from an Accept-Language header. */
export function resolveLocale(acceptLanguage: string | null | undefined): RequestLocale {
  const locale = preferredLocale(acceptLanguage);
  return { locale, spelling: spellingForLocale(locale) };
}
