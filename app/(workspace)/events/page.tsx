import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";

export const metadata = { title: "Events" };

export default function EventsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 md:px-8">
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <Content />
      </Suspense>
    </main>
  );
}

async function Content() {
  await requireUser();

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Events</h1>
      <p className="mt-2 text-sm text-slate-600">
        Your events will appear here.
      </p>
    </>
  );
}
