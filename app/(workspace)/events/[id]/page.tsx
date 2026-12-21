import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getEvent } from "@/lib/events/data";
import { getAnalysis } from "@/lib/analysis/data";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { AnalysisForm } from "./analysis-form";
import { PromotionForm } from "./promotion-form";
import { getComparison } from "@/lib/comparison/data";
import { ComparisonForm } from "./comparison-form";
import { listAttendees } from "@/lib/attendees/data";
import { AttendeeList } from "./attendee-list";
import { SourceTurnout } from "./source-turnout";
import { EventDetailsSkeleton } from "@/app/(workspace)/_components/page-skeletons";
import { GuestEventDetails } from "../_components/guest-events";

export const metadata = { title: "Event details" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default function EventDetailsPage(props: Props) {
  return <Suspense fallback={<EventDetailsSkeleton />}><Content {...props} /></Suspense>;
}

async function Content({ params, searchParams }: Props) {
  const user = await requireUser();
  const { id } = await params;
  // A guest can open only the events they are invited to; anything else is not found.
  if (user.role === "guest") return <GuestEventDetails fullName={user.fullName} id={id} />;
  const event = await getEvent(user.id, id);
  if (!event) notFound();
  const report = await getAnalysis(event.id);
  const comparison = await getComparison(event.id);
  const attendees = await listAttendees(event.id);
  const { saved } = await searchParams;
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
        <Link href="/dashboard" className="text-sm font-medium text-brand-700 hover:underline">← Back to dashboard</Link>
        {(saved === "created" || saved === "updated" || saved === "branding") && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {saved === "branding" ? "Event QR branding saved." : `Event ${saved} successfully.`}
          </p>
        )}
        <section className="space-y-6 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h2 className="text-2xl font-bold text-primary">{event.name}</h2>
            <Link href={`/events/${event.id}/edit`} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">Edit event</Link>
          </div>
          <dl className="grid gap-5 text-sm sm:grid-cols-2">
            <div><dt className="font-semibold text-primary">Date</dt><dd className="mt-1 text-primary-light">{event.event_date}</dd></div>
            <div><dt className="font-semibold text-primary">Time</dt><dd className="mt-1 text-primary-light">{event.event_time.slice(0, 5)}</dd></div>
            <div><dt className="font-semibold text-primary">Location</dt><dd className="mt-1 text-primary-light">{event.location}</dd></div>
            <div><dt className="font-semibold text-primary">Expected attendance</dt><dd className="mt-1 text-primary-light">{event.expected_attendance ?? "Not specified"}</dd></div>
            <div className="sm:col-span-2"><dt className="font-semibold text-primary">Description</dt><dd className="mt-1 whitespace-pre-wrap text-primary-light">{event.description || "No description provided."}</dd></div>
          </dl>
        </section>
        <div className="flex flex-wrap gap-3">
          <Link href={`/events/${event.id}/scan`} className="inline-block rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-100">Scan attendee QR codes</Link>
          <Link href={`/events/${event.id}/invite`} className="inline-block rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-100">Invite by QR code</Link>
          <Link href={`/events/${event.id}/branding`} className="inline-block rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-50">Customize event QR branding</Link>
        </div>
        <AttendeeList key={`attendees-${event.id}`} eventId={event.id} attendees={attendees} />
        <SourceTurnout attendees={attendees} />
        <ComparisonForm key={`comparison-${event.id}`} eventId={event.id} saved={comparison} reportAttendance={report?.metrics.attendance} />
        <PromotionForm key={`promotion-${event.id}`} eventId={event.id} />
        <AnalysisForm key={`analysis-${event.id}`} event={{
          id: event.id, name: event.name, event_date: event.event_date,
          event_time: event.event_time, location: event.location,
        }} initialReport={report} />
      </main>
    </>
  );
}
