import type { ReactNode } from "react";
import { IconBadge } from "@/app/_components/ui/icon-badge";

type Props = {
  icon: ReactNode;
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
};

export function StepCard({ icon, title, subtitle, children }: Props) {
  return (
    <section className="rounded-3xl border border-purple-100/70 bg-white p-6 shadow-[0_20px_45px_-12px_rgb(109_40_217/0.08),0_8px_16px_-8px_rgb(0_0_0/0.03)] sm:p-10">
      <header className="mb-8 flex items-center gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
        <IconBadge>{icon}</IconBadge>
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {title}
          </h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
