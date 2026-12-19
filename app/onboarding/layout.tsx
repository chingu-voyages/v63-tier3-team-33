import { SignOutButton } from "@/app/_components/sign-out-button";
import { SiteShell } from "@/app/_components/site-shell";

export default function OnboardingLayout({ children }: LayoutProps<"/onboarding">) {
  return <SiteShell action={<SignOutButton />} centered={false}>{children}</SiteShell>;
}
