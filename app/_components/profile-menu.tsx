import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { SignOutButton } from "./sign-out-button";

export async function ProfileMenu() {
  const user = await requireUser();
  const initials = user.fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <details className="group relative shrink-0">
      <summary aria-label="Account menu" className="flex cursor-pointer list-none items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-brand-600 [&::-webkit-details-marker]:hidden">
        <span className="grid size-12 overflow-hidden place-items-center rounded-full bg-brand-600 font-bold text-white ring-4 ring-brand-100">
          {user.avatarUrl ? (
            // User-supplied HTTPS hosts cannot be enumerated in Next Image's remotePatterns.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatarUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
          ) : initials}
        </span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-5 text-slate-400 group-open:rotate-180"><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </summary>
      <div className="absolute right-0 z-30 mt-3 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
        <p className="truncate px-2 py-1 text-sm font-semibold text-primary">{user.fullName}</p>
        <Link href="/settings" className="mt-2 block rounded-lg px-2 py-2 text-sm text-primary hover:bg-slate-50">Profile &amp; settings</Link>
        <div className="border-t border-slate-100 px-2 pt-2"><SignOutButton /></div>
      </div>
    </details>
  );
}
