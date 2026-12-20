import { Suspense } from "react";
import { ProfileMenu } from "./profile-menu";

export function WorkspaceHeader({ fullName }: { fullName: string }) {
  return (
    <header className="flex min-h-24 items-center justify-between gap-4 border-b border-slate-200 px-6 py-5 md:px-8">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-primary md:text-2xl">
          Welcome back, {fullName}! <span aria-hidden="true">👋</span>
        </h1>
        <p className="mt-1 text-sm text-primary/70">
          Your event workspace at a glance.
        </p>
      </div>
      <Suspense fallback={null}><ProfileMenu /></Suspense>
    </header>
  );
}
