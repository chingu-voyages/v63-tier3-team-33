"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_SPELLING, canonicalLocale, spellingForLocale, type Spelling } from "./rules";

// The browser's language and timezone can't be known on the server, so the
// server renders null and React swaps in the real values right after hydration.
const subscribe = () => () => {};
const serverValue = () => null;
const browserLocale = () => canonicalLocale(navigator.language) ?? null;
const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || null;

/** The browser's language tag, such as "en-GB", or null before hydration. */
export function useBrowserLocale(): string | null {
  return useSyncExternalStore(subscribe, browserLocale, serverValue);
}

/** The browser's IANA timezone, such as "Africa/Lagos", or null before hydration. */
export function useBrowserTimeZone(): string | null {
  return useSyncExternalStore(subscribe, browserTimeZone, serverValue);
}

/** Spelling for text produced only in the browser (Server Components use getRequestLocale). */
export function useBrowserSpelling(): Spelling {
  const locale = useBrowserLocale();
  return locale ? spellingForLocale(locale) : DEFAULT_SPELLING;
}
