import { Suspense } from "react";
import { Sidebar } from "@/app/_components/sidebar/sidebar";
import { SiteFooter } from "@/app/_components/site-shell";
import { SignOutButton } from "@/app/_components/sign-out-button";
import { TrialBanner } from "@/app/_components/trial-banner";

function SidebarFallback() {
  return (
    <aside
      aria-hidden="true"
      className="hidden h-screen w-64 shrink-0 border-r border-sidebar-stroke bg-sidebar md:block"
    />
  );
}

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1 flex-col md:flex-row">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar signOutControl={<SignOutButton />} />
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
