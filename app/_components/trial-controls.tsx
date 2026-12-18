"use client";

import { useActionState } from "react";
import Link from "next/link";
import { endTrialSession, resetTrialData, type TrialState } from "@/app/(workspace)/trial-actions";

const buttonClass =
  "rounded-lg border px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-wait disabled:opacity-60";

export function TrialControls() {
  const [resetState, resetAction, resetting] = useActionState<TrialState, FormData>(resetTrialData, {});
  const [endState, endAction, ending] = useActionState<TrialState, FormData>(endTrialSession, {});
  const busy = resetting || ending;
  const message = resetState.message ?? endState.message;

  return (
    <div className="flex flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <form action={resetAction}>
          <button type="submit" disabled={busy} className={`${buttonClass} border-amber-300 bg-white text-amber-900 hover:bg-amber-100`}>
            {resetting ? "Resetting…" : "Reset sample data"}
          </button>
        </form>
        <form
          action={endAction}
          onSubmit={(event) => {
            if (!window.confirm("End the trial? Your guest workspace and everything in it will be deleted.")) event.preventDefault();
          }}
        >
          <button type="submit" disabled={busy} className={`${buttonClass} border-amber-300 bg-white text-amber-900 hover:bg-amber-100`}>
            {ending ? "Ending…" : "End trial"}
          </button>
        </form>
        <Link href="/sign-up" className={`${buttonClass} border-brand-600 bg-brand-600 text-white hover:bg-brand-700`}>
          Create an account
        </Link>
      </div>
      {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
    </div>
  );
}
