import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon } from "@/app/(auth)/_components/icons";

type Props = { backHref: string; backLabel: ReactNode; nextLabel: string; nextIcon?: ReactNode; pending: boolean };

export function StepNav({ backHref, backLabel, nextLabel, nextIcon, pending }: Props) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
      <Link
        href={backHref}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-brand-600 px-5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <ArrowLeftIcon />
        {backLabel}
      </Link>
      <button
        type="submit"
        disabled={pending}
        className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white shadow-[0_10px_15px_-3px_rgb(124_58_237/0.3),0_4px_6px_-4px_rgb(124_58_237/0.3)] transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving…" : nextLabel}
        {!pending && (nextIcon ?? <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />)}
      </button>
    </div>
  );
}
