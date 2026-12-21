import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BrandedQr } from "@/app/_components/branded-qr";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { TicketSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { requireUser } from "@/lib/auth/session";
import { listGuestTickets } from "@/lib/qr/data";
import { ticketPayload } from "@/lib/qr/rules";

export const metadata = { title: "Your event ticket" };

export default function TicketPage({ params }: PageProps<"/dashboard/tickets/[id]">) {
  return <Suspense fallback={<TicketSkeleton />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Pick<PageProps<"/dashboard/tickets/[id]">, "params">) {
  const user = await requireUser("guest");
  const { id } = await params;
  const ticket = (await listGuestTickets()).find((item) => item.registration_id === id);
  if (!ticket) notFound();
  return <>
    <style>{`@media print { body * { visibility: hidden } .ticket-print, .ticket-print * { visibility: visible } .ticket-print { position: absolute; inset: 0 } .no-print { display: none } }`}</style>
    <WorkspaceHeader fullName={user.fullName} />
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <Link href="/dashboard" className="text-sm font-bold text-brand-700 hover:underline">← Back to dashboard</Link>
      <section className="ticket-print space-y-4 rounded-2xl border border-line-strong bg-white p-6">
        <h1 className="text-2xl font-bold text-primary">{ticket.event_name}</h1>
        <p>{ticket.attendee_name} · {ticket.registration_id}</p>
        <p>{ticket.event_date} at {ticket.event_time.slice(0, 5)} · {ticket.location}</p>
        {ticket.checked_in_at && <p className="text-sm font-semibold text-emerald-700">Checked in</p>}
        <BrandedQr data={ticketPayload(ticket.qr_token)} brand={ticket.brand} printable />
        <p className="text-sm text-slate-600">Keep this ticket private. The organizer will scan it at check-in.</p>
      </section>
    </main>
  </>;
}
