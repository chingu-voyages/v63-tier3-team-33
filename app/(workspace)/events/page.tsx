import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { Icon } from "@/app/_components/ui/icon";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { EventCreationDialog } from "./_components/event-creation/creation-dialog";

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
  const user = await requireUser();

  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="w-full px-4 py-6 md:px-8 md:py-8">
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
          <EventCreationDialog />
        </section>
      </main>
    </>
  );
}
