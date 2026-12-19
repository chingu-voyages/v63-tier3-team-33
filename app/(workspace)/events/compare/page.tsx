import Link from "next/link";
import { Suspense } from "react";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { requireUser } from "@/lib/auth/session";
import { listEvents } from "@/lib/events/data";
import { listCompletedComparisons } from "@/lib/comparison/data";
import { ComparisonTable } from "./comparison-table";
import { CompareSkeleton } from "@/app/(workspace)/_components/page-skeletons";

export const metadata = { title: "Compare events" };

export default function CompareEventsPage() {
  return <Suspense fallback={<CompareSkeleton />}><Content /></Suspense>;
}

async function Content() {
  const user = await requireUser("manager", "admin");
  const events = await listEvents(user.id);
  const completed = await listCompletedComparisons(events, new Date());
  return <>
    <WorkspaceHeader fullName={user.fullName} />
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 md:px-8">
      <Link href="/events" className="text-sm font-medium text-brand-700 hover:underline">← Back to events</Link>
      <div><h2 className="text-2xl font-bold text-primary">Compare events</h2>
        <p className="mt-1 text-sm text-primary-light">Review registrations, attendance, and targets across completed events.</p></div>
      <ComparisonTable events={completed} />
    </main>
  </>;
}
