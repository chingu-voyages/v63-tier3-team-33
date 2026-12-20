"use client";

import { useEffect } from "react";
import { SiteShell } from "./_components/site-shell";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <SiteShell>
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Something went wrong</h1>
        <p className="text-slate-600">We couldn&apos;t load this page. Please try again.</p>
        <button type="button" onClick={retry} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Try again</button>
      </div>
    </SiteShell>
  );
}
