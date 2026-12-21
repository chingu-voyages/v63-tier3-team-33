"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "../ui/icon";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: "home" },
  { href: "/events", label: "Events", icon: "events" },
  { href: "/events/compare", label: "Event Comparison", icon: "chart" },
] as const;

export function SidebarNavigation({ onNavigate, role }: { onNavigate?: () => void; role: "admin" | "manager" | "guest" }) {
  const pathname = usePathname();
  // Event comparison is an organizer tool; guests (attendees) don't see it.
  const items = role === "admin"
    ? [...navigation, { href: "/admin/accounts", label: "Account Management", icon: "users" } as const]
    : role === "guest"
      ? navigation.filter((item) => item.href !== "/events/compare")
      : navigation;

  return (
    <nav aria-label="Main navigation" className="mt-8 space-y-1">
      {items.map((item) => {
        const active =
          item.href === "/events"
            ? pathname.startsWith(item.href) && pathname !== "/events/compare"
            : pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              active
                ? "bg-brand-600 text-white shadow-sm shadow-brand-600/25"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
