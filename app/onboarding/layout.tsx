import { Logo } from "@/app/(auth)/_components/logo";
import { SignOutButton } from "@/app/_components/sign-out-button";

export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return (
    <div className="flex flex-1 flex-col bg-auth-backdrop">
      <header className="flex items-center justify-between gap-4 px-4 py-5 sm:px-10">
        <Logo />
        <SignOutButton />
      </header>
      <main className="flex-1 px-4 pt-4 pb-12 sm:px-10">{children}</main>
      <footer className="border-t border-purple-100/60 bg-white/40 px-4 py-4 backdrop-blur-xs">
        <p className="text-center text-xs text-slate-400">© 2026 EventPlanner. All rights reserved.</p>
      </footer>
    </div>
  );
}
