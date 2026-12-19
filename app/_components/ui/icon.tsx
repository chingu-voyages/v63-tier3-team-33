import type { ReactNode } from "react";

export type IconName =
  | "home"
  | "events"
  | "menu"
  | "close"
  | "plus"
  | "ai"
  | "sparkles"
  | "clipboard"
  | "star"
  | "bolt"
  | "edit"
  | "check"
  | "arrow-right"
  | "search"
  | "users"
  | "chart";

const iconPaths: Record<IconName, ReactNode> = {
  home: (
    <>
      <path d="m3 10 9-7 9 7" />
      <path d="M5 9v12h14V9M9 21v-6h6v6" />
    </>
  ),
  events: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  search: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5" />,
  users: <path d="M9 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM2 20a7 7 0 0 1 14 0M16 4.5a4 4 0 0 1 0 7M18.5 14.5A7 7 0 0 1 22 20" />,
  chart: <path d="M4 21V11h4v10M10 21V3h4v18M16 21v-7h4v7M2 21h20" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  ai: (
    <>
      <path d="m14 3 2.1 5.9L22 11l-5.9 2.1L14 19l-2.1-5.9L6 11l5.9-2.1L14 3Z" />
      <path d="M5 2v5M2.5 4.5h5M5 17v5M2.5 19.5h5" />
    </>
  ),
  sparkles: (
    <>
      <path fill="currentColor" d="M16 1C17.4 8.5 18.9 10 23 12c-4.1 1.4-5.6 2.9-7 11-1.4-8.1-2.9-9.6-7-11 4.1-2 5.6-3.5 7-11Z" />
      <path fill="currentColor" d="M5.5 3c.6 2.7 1.3 3.4 4 4-.7.7-1.3 1.4-4 2-.6-2.6-1.3-3.3-4-4 2.7-.6 3.4-1.3 4-2Z" />
      <path fill="currentColor" d="M6 14c.5 2.4 1.1 3 3.5 3.5-.6.7-1.2 1.3-3.5 2-.5-2.4-1.1-3-3.5-3.5C4.9 15.4 5.5 14.8 6 14Z" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V3h6v4H9V4ZM9 13h6M9 17l1.5 1.5L14 15" />
    </>
  ),
  star: <path fill="currentColor" d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />,
  bolt: <path fill="currentColor" d="M18.5 1 8 12h5l-2.5 11L21 10.5h-5L18.5 1Z" />,
  edit: (
    <>
      <path d="M14 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9" />
      <path d="m18 2 4 4L11 17l-5 1 1-5L18 2Z" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  "arrow-right": <path d="M4 12h16m-4-4 4 4-4 4" />,
};

export function Icon({
  name,
  className = "size-5 shrink-0",
  strokeWidth = 1.8,
  strokeColor = "currentColor",
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
  strokeColor?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}
