import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { listEvents } from "@/lib/events/data";
import { Icon } from "@/app/_components/ui/icon";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { CreateEventLink, EventList } from "./_components/event-list";

export const metadata = { title: "Events" };

export default function EventsPage() {
  return (
    <>
      <Suspense fallback={<p className="text-sm text-primary-light/75">Loading…</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const user = await requireUser("manager", "admin");
  const events = await listEvents(user.id);

  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="w-full space-y-6 px-4 py-6 md:px-8 md:py-8">
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
              <Icon name="events" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-primary">
                Events
              </h2>
              <p className="mt-0.5 text-sm text-primary-light/75">
                Create, manage and track all your events in one place.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/events/compare" className="inline-flex items-center justify-center rounded-xl border border-line-strong bg-white px-4 py-2.5 text-sm font-semibold text-primary hover:bg-slate-50">Compare events</Link>
            <CreateEventLink fromEvents />
          </div>
        </section>
        <EventList events={events} fromEvents />
      </main>
    </>
  );
}
