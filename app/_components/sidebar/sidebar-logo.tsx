import Link from "next/link";
import type { MouseEventHandler } from "react";
import { CalendarCheckIcon } from "@/app/(auth)/_components/icons";

type SidebarLogoProps = {
  iconOnly?: boolean;
  href?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function SidebarLogo({
  iconOnly = false,
  href = "/dashboard",
  onClick,
}: SidebarLogoProps) {
  const iconSize = iconOnly ? "size-9" : "size-10";
  const iconClass = `${iconSize} rounded-xl bg-linear-45 from-brand-700 via-brand-600 to-indigo-500 shadow-[0_4px_6px_-1px_rgb(139_92_246/0.25),0_2px_4px_-2px_rgb(139_92_246/0.25)]`;

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={iconOnly ? "EventPlanner dashboard" : undefined}
      className={`flex w-fit items-center ${iconOnly ? "gap-0" : "gap-2.5"} rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white`}
    >
      <div
        className={`flex shrink-0 items-center justify-center text-white ${iconClass}`}
      >
        <CalendarCheckIcon
          className={iconOnly ? "size-4" : "size-5"}
          strokeWidth={2.2}
        />
      </div>
      {!iconOnly && (
        <div>
          <div className="text-sm leading-5 font-extrabold tracking-tight text-white">
            Event<span className="text-brand-300">Planner</span>
          </div>
          <div className="text-[9px] tracking-wider text-brand-300/70 uppercase">
            Plan • Manage • Analyze
          </div>
        </div>
      )}
    </Link>
  );
}
