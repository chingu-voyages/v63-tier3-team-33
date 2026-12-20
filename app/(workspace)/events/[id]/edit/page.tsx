import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { eventInput, getEvent } from "@/lib/events/data";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { EventForm } from "../../_components/event-form";
import { EventFormSkeleton } from "@/app/(workspace)/_components/page-skeletons";

export const metadata = { title: "Edit event" };

export default function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<EventFormSkeleton />}><Content params={params} /></Suspense>;
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("manager", "admin");
  const { id } = await params;
  const event = await getEvent(user.id, id);
  if (!event) notFound();
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
        <div>
          <h2 className="text-2xl font-bold text-primary">Edit event</h2>
          <p className="mt-1 text-sm text-primary-light/75">Update your event details.</p>
        </div>
        <EventForm initial={eventInput(event)} id={event.id} />
      </main>
    </>
  );
}
