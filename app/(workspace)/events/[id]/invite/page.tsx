import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { InviteSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { getInvitePath } from "@/lib/events/invite";
import { eventQrBrand } from "@/lib/qr/event-branding";
import { InvitePanel } from "./invite-panel";

export const metadata = { title: "Invite guests" };

export default function InvitePage({ params }: PageProps<"/events/[id]/invite">) {
  return <Suspense fallback={<InviteSkeleton />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Pick<PageProps<"/events/[id]/invite">, "params">) {
  const user = await requireUser("manager", "admin");
  const { id } = await params;
  const event = await getEvent(user.id, id);
  if (!event) notFound();
  const [path, brand] = await Promise.all([getInvitePath(user.id, event.id), eventQrBrand(user.id, event)]);
  if (!path) notFound();
  return <>
    <style>{`@media print { body * { visibility: hidden } .invite-print, .invite-print * { visibility: visible } .invite-print { position: absolute; inset: 0 } .no-print { display: none } }`}</style>
    <WorkspaceHeader fullName={user.fullName} />
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <Link href={`/events/${id}`} className="text-sm font-bold text-brand-700 hover:underline">← Back to event</Link>
      <section className="invite-print space-y-4 rounded-2xl border border-line-strong bg-white p-6">
        <h1 className="text-2xl font-bold text-primary">Invite guests to {event.name}</h1>
        <p className="text-sm text-slate-600">
          Guests scan this code, sign in or register with a Guest account, and are added to your attendee list
          with a ticket on their dashboard. This one code works for everyone you share it with (each email is added once),
          so share it only with people you want at the event. Regenerate it to stop earlier codes from working.
        </p>
        <InvitePanel eventId={event.id} path={path} brand={brand} />
      </section>
    </main>
  </>;
}
