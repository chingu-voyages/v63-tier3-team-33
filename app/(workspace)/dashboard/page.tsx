import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { listEvents } from "@/lib/events/data";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { OnboardingCompleteBanner } from "@/app/_components/onboarding-complete-banner";
import { FinishSetupBanner } from "@/app/_components/finish-setup-banner";
import { pendingOnboardingPath } from "@/lib/onboarding/progress";
import { WorkspaceHeader } from "@/app/_components/workspace-header";
import { loadTurnout } from "@/lib/comparison/data";
import { CreateEventLink, EventList } from "../events/_components/event-list";
import { StatCards } from "../events/_components/stat-cards";
import { PerformanceCard } from "./performance-card";
import { GuestDashboard } from "./guest-dashboard";
import { DashboardSkeleton } from "@/app/(workspace)/_components/page-skeletons";

export const metadata: Metadata = { title: "Your events" };

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <>
      <Suspense fallback={<DashboardSkeleton />}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function InviteBanner({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const { invite } = await searchParams;
  if (invite === "claimed") {
    return <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">You&apos;re on the guest list. Your ticket is under &quot;Your event tickets&quot;.</p>;
  }
  if (invite === "failed" || invite === "invalid") {
    return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">This invite link isn&apos;t valid any more, or your email address isn&apos;t confirmed.</p>;
  }
  return null;
}

async function Content({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser();
  const [events, setupPath] = await Promise.all([
    user.role === "guest" ? null : listEvents(user.id),
    pendingOnboardingPath(user),
  ]);
  const now = new Date();
  const turnout = events ? await loadTurnout(events, now) : {};
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 md:px-8">
        <VerifiedBanner searchParams={searchParams} />
        <OnboardingCompleteBanner searchParams={searchParams} />
        <InviteBanner searchParams={searchParams} />
        {setupPath && <FinishSetupBanner href={setupPath} />}
        {events ? (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-primary">Dashboard</h2>
                <p className="mt-1 text-sm text-primary-light/75">Manage your events in one place.</p>
              </div>
              <CreateEventLink />
            </section>
            <StatCards eventCount={events.length} turnout={turnout} />
            <div className="grid gap-4 lg:grid-cols-3">
              <PerformanceCard events={events} turnout={turnout} />
              <nav aria-labelledby="quick-actions" className="rounded-2xl bg-linear-to-br from-brand-700 to-indigo-900 p-5 text-white shadow-sm">
                <h3 id="quick-actions" className="font-bold">Quick actions</h3>
                <ul className="mt-4 space-y-2 text-sm font-semibold">
                  {([["/events/new", "Create an event"], ["/events", "Find an event"], ["/events/compare", "Compare past events"]] as const).map(([href, label]) =>
                    <li key={href}><Link href={href} className="flex justify-between rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20">{label}<span aria-hidden="true">→</span></Link></li>)}
                </ul>
              </nav>
            </div>
            <section aria-labelledby="your-events">
              <h3 id="your-events" className="mb-4 text-lg font-semibold text-primary">Your events</h3>
              <EventList events={events} turnout={turnout} today={now.toISOString().slice(0, 10)} />
            </section>
          </>
        ) : (
          <GuestDashboard />
        )}
      </main>
    </>
  );
}
