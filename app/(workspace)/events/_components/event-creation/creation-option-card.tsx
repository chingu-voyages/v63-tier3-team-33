import type { ReactNode } from "react";
import { Icon } from "@/app/_components/ui/icon";
import { IconBadge } from "@/app/_components/ui/icon-badge";
import type { CreationMethod } from "./creation-options";

export type { CreationMethod } from "./creation-options";

function CheckList({
  items,
  tone,
}: {
  items: string[];
  tone: "brand" | "neutral";
}) {
  const markerClass =
    tone === "brand"
      ? "bg-brand-100 text-brand-700"
      : "bg-primary/5 text-primary-light/80";

  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-2.5 text-primary-light">
          <span
            aria-hidden="true"
            className={`grid size-5 shrink-0 place-items-center rounded-full ${markerClass}`}
          >
            <Icon name="check" className="size-3" strokeWidth={2.6} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function SetupStep({
  number,
  label,
  active = false,
}: {
  number: number;
  label: string;
  active?: boolean;
}) {
  const tone = active
    ? {
        text: "text-brand-700",
        badge: "bg-brand-100 text-brand-700",
      }
    : {
        text: "text-primary-light/80",
        badge: "bg-primary/10 text-primary-light/80",
      };

  return (
    <li
      className={`flex min-w-0 items-center justify-center gap-1 whitespace-nowrap text-[11px] font-medium ${tone.text} @[18rem]:gap-1.5 @[18rem]:text-xs`}
    >
      <span
        className={`grid size-5 shrink-0 place-items-center rounded-full font-bold @[18rem]:size-6 ${tone.badge}`}
      >
        {number}
      </span>
      {label}
    </li>
  );
}

function SetupStepArrow() {
  return (
    <li aria-hidden="true" className="shrink-0">
      <Icon
        name="arrow-right"
        className="size-3 rotate-90 text-primary-light/60 @[15rem]:size-3.5 @[15rem]:rotate-0"
      />
    </li>
  );
}

type CreationOptionCardProps = {
  method: CreationMethod;
  selected: boolean;
  badge: string;
  badgeIcon?: ReactNode;
  title: string;
  description: string;
  icon: ReactNode;
  features: string[];
  children: ReactNode;
};

export function CreationOptionCard({
  method,
  selected,
  badge,
  badgeIcon,
  title,
  description,
  icon,
  features,
  children,
}: CreationOptionCardProps) {
  return (
    <article
      className={`relative flex h-full min-w-0 flex-col gap-1.5 rounded-2xl border p-5 text-xs transition-colors sm:p-7 ${
        selected
          ? "border-brand-300 bg-brand-50/30"
          : "border-line-strong bg-secondary"
      }`}
      data-method={method}
    >
      <span
        className={`absolute -top-3 right-6 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
          selected
            ? "border-brand-500 bg-brand-600 text-secondary shadow-md shadow-brand-500/25"
            : "border-line-strong bg-line text-primary-light/80"
        }`}
      >
        {badgeIcon}
        {badge}
      </span>
      <IconBadge size="md" tone={method === "ai" ? "gradient" : "brand"}>
        {icon}
      </IconBadge>
      <h3 className="mt-2.5 text-lg font-bold text-primary">{title}</h3>
      <p className=" leading-relaxed text-primary/70">{description}</p>
      {method === "ai" && (
        <>
          <div className="mt-3.5 flex min-w-0 items-center justify-between gap-3 rounded-xl bg-primary p-3 text-secondary/80">
            <span className="min-w-0 flex-1 italic wrap-break-word">
              “Fintech summit in Lagos for 800 guests...”
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-500/20 border border-brand-500/40 px-2.5 py-1 text-xs text-secondary">
              <Icon
                name="bolt"
                className="size-3.5 text-yellow-300"
                strokeColor="#fb923c"
                strokeWidth={1.1}
              />
              AI suggestions
            </span>
          </div>
        </>
      )}
      {method === "manual" && (
        <>
          <div className="@container mt-2 space-y-2 rounded-xl border border-line-strong bg-primary/5 p-3">
            <ol
              aria-label="Event setup steps"
              className="flex flex-col items-center justify-center gap-2 @[15rem]:flex-row @[15rem]:justify-between @[15rem]:gap-1.5"
            >
              <SetupStep number={1} label="Details" active />
              <SetupStepArrow />
              <SetupStep number={2} label="Tickets" />
              <SetupStepArrow />
              <SetupStep number={3} label="Review" />
            </ol>
            <div
              role="progressbar"
              aria-label="Setup progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={33}
              className="h-2 overflow-hidden rounded-full bg-primary/10"
            >
              <div className="h-full w-1/3 rounded-full bg-brand-300" />
            </div>
          </div>
        </>
      )}
      <div aria-hidden="true" className="mb-5.5 border-t border-line" />
      <CheckList items={features} tone={method === "ai" ? "brand" : "neutral"} />
      <div className="mt-auto w-full min-w-0 pt-6">{children}</div>
    </article>
  );
}
