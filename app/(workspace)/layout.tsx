import { Suspense } from "react";
import { Sidebar } from "@/app/_components/sidebar/sidebar";
import { SiteFooter } from "@/app/_components/site-shell";
import { SignOutButton } from "@/app/_components/sign-out-button";
import { TrialBanner } from "@/app/_components/trial-banner";
import { Skeleton } from "@/app/_components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";

function SidebarFallback() {
  return (
    <aside
      aria-hidden="true"
      className="sticky top-0 z-30 h-16 w-full shrink-0 border-sidebar-stroke bg-sidebar px-4 py-3 md:h-screen md:w-64 md:border-r md:px-5 md:py-6"
    >
      <Skeleton className="h-10 w-36 bg-white/15" />
    </aside>
  );
}

async function WorkspaceSidebar() {
  const user = await requireUser();
  return <Sidebar role={user.role} signOutControl={<SignOutButton />} />;
}

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col md:flex-row">
      <Suspense fallback={<SidebarFallback />}>
        <WorkspaceSidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={null}>
          <TrialBanner />
        </Suspense>
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </div>
    </div>
  );
}
