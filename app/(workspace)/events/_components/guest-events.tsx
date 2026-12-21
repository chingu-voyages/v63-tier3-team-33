import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/app/_components/ui/icon";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { eventCategoryLabel } from "@/lib/events/browse";
import { listGuestEvents } from "@/lib/events/guest-data";
import { PLACE_ATTRIBUTION } from "@/lib/events/places";
import { listGuestTickets, type GuestTicket } from "@/lib/qr/data";
import { GuestEventBrowser } from "./guest-event-browser";
import { RegisterButton } from "./register-button";

/** Registration IDs for each event, from the guest's tickets. */
export function ticketsByEvent(tickets: Pick<GuestTicket, "event_id" | "registration_id">[]): Record<string, string[]> {
  const byEvent: Record<string, string[]> = {};
  for (const { event_id, registration_id } of tickets) byEvent[event_id] = [...(byEvent[event_id] ?? []), registration_id];
  return byEvent;
}

/** The Events page for a guest: the events they are registered for, plus open events they can join. */
export async function GuestEvents({ fullName }: { fullName: string }) {
  const [events, tickets] = await Promise.all([listGuestEvents(), listGuestTickets()]);
  return (
    <>
      <WorkspaceHeader fullName={fullName} />
      <main className="w-full space-y-6 px-4 py-6 md:px-8 md:py-8">
        <section className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
            <Icon name="events" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-primary">Find events</h2>
            <p className="mt-0.5 text-sm text-primary-light/75">Browse open events and the ones you&apos;re registered for, by city, distance or type.</p>
          </div>
        </section>
        <GuestEventBrowser events={events} ticketsByEvent={ticketsByEvent(tickets)} today={new Date().toISOString().slice(0, 10)} />
      </main>
    </>
  );
}

/** An event the guest is registered for or can join, with their tickets. Any other event is not found. */
export async function GuestEventDetails({ fullName, id }: { fullName: string; id: string }) {
  const [events, tickets] = await Promise.all([listGuestEvents(), listGuestTickets()]);
  const event = events.find((item) => item.id === id);
  if (!event) notFound();
  const mine = tickets.filter((ticket) => ticket.event_id === event.id);
  return (
    <>
      <WorkspaceHeader fullName={fullName} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
        <Link href="/events" className="text-sm font-medium text-brand-700 hover:underline">← Back to events</Link>
        <section className="space-y-6 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
          <h2 className="break-words text-2xl font-bold text-primary">{event.name}</h2>
          <dl className="grid gap-5 text-sm sm:grid-cols-2">
            <div><dt className="font-semibold text-primary">Date</dt><dd className="mt-1 text-primary-light">{event.event_date}</dd></div>
            <div><dt className="font-semibold text-primary">Time</dt><dd className="mt-1 text-primary-light">{event.event_time.slice(0, 5)}</dd></div>
            <div><dt className="font-semibold text-primary">Location</dt><dd className="mt-1 break-words text-primary-light">{event.location}</dd></div>
            <div><dt className="font-semibold text-primary">City</dt><dd className="mt-1 break-words text-primary-light">{event.place_name ?? "Not specified"}</dd></div>
            <div><dt className="font-semibold text-primary">Type</dt><dd className="mt-1 text-primary-light">{eventCategoryLabel(event.category)}</dd></div>
            <div><dt className="font-semibold text-primary">Organizer</dt><dd className="mt-1 break-words text-primary-light">{event.organiser || "Not specified"}</dd></div>
            <div className="sm:col-span-2"><dt className="font-semibold text-primary">Description</dt><dd className="mt-1 whitespace-pre-wrap break-words text-primary-light">{event.description || "No description provided."}</dd></div>
          </dl>
          {event.place_name && (
            <p className="text-xs text-slate-500">
              <a href={PLACE_ATTRIBUTION.href} target="_blank" rel="noopener noreferrer" className="underline">{PLACE_ATTRIBUTION.label}</a>
            </p>
          )}
        </section>
        {!mine.length && event.open_registration && (
          <section aria-labelledby="register" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
            <div>
              <h3 id="register" className="font-semibold text-primary">Registration is open</h3>
              <p className="mt-1 text-sm text-primary-light">We&apos;ll use your profile name and account email, and add a ticket to your dashboard.</p>
            </div>
            <RegisterButton eventId={event.id} eventName={event.name} />
          </section>
        )}
        <section aria-labelledby="your-tickets" className={`space-y-3 ${mine.length ? "" : "hidden"}`}>
          <h3 id="your-tickets" className="text-lg font-semibold text-primary">Your tickets</h3>
          <ul className="space-y-3">
            {mine.map((ticket) => (
              <li key={ticket.registration_id} className="rounded-xl border border-line-strong bg-white p-5">
                <p className="font-bold text-primary">{ticket.attendee_name} · {ticket.registration_id}</p>
                {ticket.checked_in_at && <p className="mt-1 text-sm font-semibold text-emerald-700">Checked in</p>}
                <Link href={`/dashboard/tickets/${ticket.registration_id}`} className="mt-3 inline-block text-sm font-bold text-brand-700 hover:underline">View and print QR code</Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
