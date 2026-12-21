import Link from "next/link";
import { Icon } from "@/app/_components/ui/icon";
import { listGuestEvents } from "@/lib/events/guest-data";
import { listGuestTickets } from "@/lib/qr/data";
import { EventRow } from "../events/_components/guest-event-browser";
import { ticketsByEvent } from "../events/_components/guest-events";

const findLink = "inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700";

/** A guest's dashboard: the events they are signed up for, upcoming first. */
export async function GuestDashboard() {
  const [events, tickets] = await Promise.all([listGuestEvents(), listGuestTickets()]);
  const registered = events.filter((event) => event.registered);
  const byEvent = ticketsByEvent(tickets);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <section aria-labelledby="guest-events" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="guest-events" className="text-2xl font-bold text-primary">Your event tickets</h2>
          <p className="mt-1 text-sm text-slate-600">Events you&apos;re signed up for, with your tickets.</p>
        </div>
        <Link href="/events" className={findLink}><Icon name="search" className="size-4" /> Find events</Link>
      </div>
      {registered.length ? (
        <ul className="space-y-3">
          {registered.map((event) => <EventRow key={event.id} event={event} tickets={byEvent[event.id] ?? []} today={today} />)}
        </ul>
      ) : (
        <div className="rounded-2xl border border-line-strong bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon name="events" /></div>
          <h3 className="mt-4 text-lg font-semibold text-primary">You&apos;re not signed up for any events yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-primary-light/75">
            Ask the organizer to add your account email to their attendee list, or browse open events and register yourself.
          </p>
          <div className="mt-5"><Link href="/events" className={findLink}><Icon name="search" className="size-4" /> Browse and search events</Link></div>
        </div>
      )}
    </section>
  );
}
