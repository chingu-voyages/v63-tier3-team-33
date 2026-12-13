import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { VerifiedBanner } from "@/app/_components/verified-banner";
import { OnboardingCompleteBanner } from "@/app/_components/onboarding-complete-banner";
import { WorkspaceHeader } from "@/app/_components/workspace-header";

export const metadata: Metadata = { title: "Your events" };

// Placeholder for the Guest Dashboard ticket. It's the guest (and admin)
// landing page from AC5. It needs a verified, signed-in user of any role.
export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <>
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading…</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/dashboard">, "searchParams">) {
  const user = await requireUser();
  return (
    <>
      <WorkspaceHeader fullName={user.fullName} />
      <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-10">
        <VerifiedBanner searchParams={searchParams} />
        <OnboardingCompleteBanner searchParams={searchParams} />
        <p className="text-zinc-600">Events you&apos;re invited to will appear here.</p>
      </main>
    </>
  );
}
