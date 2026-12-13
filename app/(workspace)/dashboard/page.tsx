import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { listEvents } from "@/lib/events/data";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { OnboardingCompleteBanner } from "@/app/_components/onboarding-complete-banner";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { CreateEventLink, EventList } from "../events/_components/event-list";

export const metadata: Metadata = { title: "Your events" };

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser();
  const events = user.role === "guest" ? null : await listEvents(user.id);
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 md:px-8">
        <VerifiedBanner searchParams={searchParams} />
        <OnboardingCompleteBanner searchParams={searchParams} />
        {events ? (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-primary">Dashboard</h2>
                <p className="mt-1 text-sm text-primary-light/75">Manage your events in one place.</p>
              </div>
              <CreateEventLink />
            </section>
            <section aria-labelledby="your-events">
              <h3 id="your-events" className="mb-4 text-lg font-semibold text-primary">Your events</h3>
              <EventList events={events} />
            </section>
          </>
        ) : <p className="text-zinc-600">Events you&apos;re invited to will appear here.</p>}
      </main>
    </>
  );
}
