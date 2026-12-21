import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { requireOnboardingForEvents } from "@/lib/onboarding/progress";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { EventForm } from "../_components/event-form";
import { EventFormSkeleton } from "@/app/(workspace)/_components/page-skeletons";

export const metadata = { title: "Create event" };

export default function NewEventPage({ searchParams }: { searchParams: Promise<{ from?: string; assist?: string }> }) {
  return <Suspense fallback={<EventFormSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: { searchParams: Promise<{ from?: string; assist?: string }> }) {
  const user = await requireUser("manager", "admin");
  await requireOnboardingForEvents(user);
  const { from, assist } = await searchParams;
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
        <div>
          <h2 className="text-2xl font-bold text-primary">Create event</h2>
          <p className="mt-1 text-sm text-primary-light/75">Enter your event details or get AI suggestions.</p>
        </div>
        <EventForm cancelHref={from === "events" ? "/events" : "/dashboard"} suggest={assist === "1"} />
      </main>
    </>
  );
}
