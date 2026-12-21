import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { localizeSpelling, resolveLocale, type RequestLocale } from "./rules";

/**
 * The reader's locale and spelling, from the request's Accept-Language header.
 * Reading headers makes the caller dynamic, so call this inside a <Suspense>
 * boundary (or use <Localized>, which brings its own). Cached per request.
 */
export const getRequestLocale = cache(async (): Promise<RequestLocale> => {
  return resolveLocale((await headers()).get("accept-language"));
});

/** `text` spelled for the current reader ("organisation" or "organization"). */
export async function localized(text: string): Promise<string> {
  return localizeSpelling(text, (await getRequestLocale()).spelling);
}
