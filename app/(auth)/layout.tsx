import { SiteShell } from "@/app/_components/site-shell";

// `(auth)` is a route group: the parentheses keep it out of the URL, so
// app/(auth)/sign-up/page.tsx is served at /sign-up.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <SiteShell>{children}</SiteShell>;
}
