import Image from "next/image";
import type { ReactNode } from "react";
import stage from "./event-stage.jpg";
import { CalendarIcon, ChartIcon, RocketIcon, UsersIcon } from "./icons";

const FEATURES: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <CalendarIcon className="size-5" />,
    title: "Create & Host Unforgettable Events",
    body: "Create events, set attendance targets, and keep every detail in one place.",
  },
  {
    icon: <UsersIcon className="size-5" />,
    title: "Simple Attendee Management",
    body: "Build your guest list, check people in with one click, and see which sources drive turnout.",
  },
  {
    icon: <ChartIcon className="size-5" />,
    title: "AI-Powered Promotion & Insights",
    body: "Draft emails and social posts, then review attendance, revenue, and recommendations.",
  },
];

/**
 * Left-hand marketing column on the sign-up and sign-in pages. Hidden below `lg`, so on
 * phones the form comes first. A Server Component: zero client JS.
 */
export function BrandPanel({ heading, intro }: { heading: ReactNode; intro: string }) {
  return (
    <section aria-label="About EventPlanner" className="hidden flex-col gap-8 px-4 py-2 lg:flex">
      <div className="space-y-4">
        <div className="space-y-3 pt-2">
          <h2 className="text-5xl leading-none font-black tracking-tight text-slate-900">
            {heading}
          </h2>
          <p className="max-w-xl text-lg leading-7 text-slate-600">
            {intro}
          </p>
        </div>
      </div>

      <ul className="space-y-4 pt-1">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="flex gap-4">
            <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-2xl border border-brand-200/60 bg-brand-100/90 text-brand-600 shadow-xs">
              {feature.icon}
            </span>
            <div>
              <h3 className="font-bold text-slate-900">{feature.title}</h3>
              <p className="text-sm text-slate-500">{feature.body}</p>
            </div>
          </li>
        ))}
      </ul>

      {/* The overlay keeps the banner text readable. */}
      <figure className="relative h-72 overflow-hidden rounded-3xl border border-white/60 bg-indigo-950 shadow-xl">
        <Image src={stage} alt="Speaker presenting on stage to a full audience" fill sizes="576px" loading="eager" className="object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
        <figcaption className="absolute bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-white/20 bg-indigo-950/55 px-4 py-2.5 shadow-lg backdrop-blur-md">
          <span className="flex size-8 items-center justify-center rounded-xl bg-brand-500/80 text-white">
            <RocketIcon />
          </span>
          <span>
            <span className="block text-sm font-bold tracking-wide text-white">Smarter Events. Greater Impact.</span>
            <span className="block text-[11px] text-purple-200">Plan, manage and analyze in one place</span>
          </span>
        </figcaption>
      </figure>
    </section>
  );
}
