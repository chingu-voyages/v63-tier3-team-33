import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { EventForm } from "../_components/event-form";

export const metadata = { title: "Create event" };

export default function NewEventPage() {
  return <Suspense fallback={<p className="p-6">Loading...</p>}><Content /></Suspense>;
}

async function Content() {
  const user = await requireUser("manager", "admin");
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 md:px-8">
        <div>
          <h2 className="text-2xl font-bold text-primary">Create event</h2>
          <p className="mt-1 text-sm text-primary-light/75">Enter your event details manually.</p>
        </div>
        <EventForm />
      </main>
    </>
  );
}
