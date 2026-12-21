import { Suspense } from "react";
import { localized } from "@/lib/locale/request";

/**
 * Text spelled for the reader ("organisation" or "organization"), for Server
 * Components. It reads the request, so it brings its own Suspense boundary and
 * can sit in a page's static shell. While it resolves, the text shows as written.
 * Client Components should take a `spelling` prop and use localizeSpelling().
 */
export function Localized({ text }: { text: string }) {
  return <Suspense fallback={text}><Resolved text={text} /></Suspense>;
}

async function Resolved({ text }: { text: string }) {
  return await localized(text);
}
