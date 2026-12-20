import Link from "next/link";
import type { MouseEventHandler } from "react";
import { CalendarCheckIcon } from "@/app/(auth)/_components/icons";

type SidebarLogoProps = { onClick?: MouseEventHandler<HTMLAnchorElement> };

export function SidebarLogo({ onClick }: SidebarLogoProps) {
  return (
    <Link href="/dashboard" onClick={onClick}
      className="flex w-fit items-center gap-2.5 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-45 from-brand-700 via-brand-600 to-indigo-500 text-white shadow-[0_4px_6px_-1px_rgb(139_92_246/0.25),0_2px_4px_-2px_rgb(139_92_246/0.25)]">
        <CalendarCheckIcon className="size-5" strokeWidth={2.2} />
      </span>
      <span>
        <span className="block text-sm leading-5 font-extrabold tracking-tight text-white">Event<span className="text-brand-300">Planner</span></span>
        <span className="block text-[9px] tracking-wider text-brand-300/70 uppercase">Plan • Manage • Analyze</span>
      </span>
    </Link>
  );
}
