import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "./_components/site-shell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell>
      <div className="max-w-md space-y-4 text-center">
        <p className="text-sm font-bold tracking-widest text-brand-700">404</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Page not found</h1>
        <p className="text-slate-600">This page doesn&apos;t exist, or you don&apos;t have access to it.</p>
        <Link href="/" className="inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Go to the home page</Link>
      </div>
    </SiteShell>
  );
}
