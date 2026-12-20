import type { ReactNode } from "react";
import { Logo } from "@/app/(auth)/_components/logo";

/** Every screen ends with this footer, so the repository link is always available. */
export function SiteFooter({ className = "border-t border-line-strong bg-white/60 text-slate-600" }: { className?: string }) {
  return (
    <footer className={`px-4 py-4 text-center text-xs ${className}`}>
      © 2026 EventPlanner ·{" "}
      <a href="https://github.com/chingu-voyages/v63-tier3-team-33" target="_blank" rel="noreferrer"
        className="font-semibold underline underline-offset-2">GitHub repository</a>
    </footer>
  );
}

/** Header, page area and footer for screens outside the workspace. */
export function SiteShell({ action, centered = true, children }: { action?: ReactNode; centered?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-auth-backdrop">
      <header className="flex items-center justify-between gap-4 px-4 py-5 sm:px-10">
        <Logo />
        {action}
      </header>
      <main className={`flex-1 px-4 pt-4 pb-12 sm:px-10 ${centered ? "flex items-center justify-center" : ""}`}>{children}</main>
      <SiteFooter />
    </div>
  );
}
