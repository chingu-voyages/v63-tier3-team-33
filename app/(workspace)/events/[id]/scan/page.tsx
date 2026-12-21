import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { ScannerSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { eventQrBrand } from "@/lib/qr/event-branding";
import { ScannerEntry } from "./scanner-entry";

export const metadata = { title: "Scan attendee tickets" };

export default function ScanPage({ params }: PageProps<"/events/[id]/scan">) {
  return <Suspense fallback={<ScannerSkeleton />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Pick<PageProps<"/events/[id]/scan">, "params">) {
  const user = await requireUser("manager", "admin");
  const { id } = await params;
  const event = await getEvent(user.id, id);
  if (!event) notFound();
  const brand = await eventQrBrand(user.id, event);
  return <>
    <WorkspaceHeader fullName={user.fullName} />
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <Link href={`/events/${id}`} className="text-sm font-bold text-brand-700 hover:underline">← Back to event</Link>
      <section className="space-y-4 rounded-2xl border border-line-strong bg-white p-6">
        <h1 className="text-2xl font-bold text-primary">Scan tickets for {event.name}</h1>
        <ScannerEntry eventId={id} brand={brand} />
      </section>
    </main>
  </>;
}
