import Link from "next/link";
import { Localized } from "./localized";

/** Shown to organizers who left onboarding early: events can't be created until it's done. */
export function FinishSetupBanner({ href }: { href: string }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p>
        <strong className="font-semibold"><Localized text="Finish setting up your organisation." /></strong>{" "}
        You need to complete setup before you can create events.
      </p>
      <Link href={href} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700">
        Continue setup
      </Link>
    </div>
  );
}
