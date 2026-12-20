import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { listEvents } from "@/lib/events/data";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { OnboardingCompleteBanner } from "@/app/_components/onboarding-complete-banner";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { CreateEventLink, EventList } from "../events/_components/event-list";
import { listGuestTickets } from "@/lib/qr/data";
import Link from "next/link";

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
  const tickets = user.role === "guest" ? await listGuestTickets() : [];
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
        ) : (
          <section aria-labelledby="guest-tickets" className="space-y-4">
            <h2 id="guest-tickets" className="text-2xl font-bold text-primary">Your event tickets</h2>
            <p className="text-sm text-slate-600">Tickets appear when an organizer registers your verified account email.</p>
            {tickets.length ? <ul className="space-y-3">{tickets.map((ticket) => (
              <li key={ticket.registration_id} className="rounded-xl border border-line-strong bg-white p-5">
                <h3 className="font-bold text-primary">{ticket.event_name}</h3>
                <p className="mt-1 text-sm text-slate-600">{ticket.event_date} at {ticket.event_time.slice(0, 5)} · {ticket.location}</p>
                <Link href={`/dashboard/tickets/${ticket.registration_id}`} className="mt-3 inline-block text-sm font-bold text-brand-700 hover:underline">View and print QR code</Link>
              </li>
            ))}</ul> : <p className="text-zinc-600">No tickets yet. Ask the organizer to add your account email to their attendee list.</p>}
          </section>
        )}
      </main>
    </>
  );
}
