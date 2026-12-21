"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/app/_components/ui/icon";
import type { Attendee } from "@/lib/attendees/rules";
import { setCheckedIn } from "./attendee-action";

export function CheckInButton({ eventId, attendee }: { eventId: string; attendee: Attendee }) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const checkedIn = !!attendee.checked_in_at;
  return (
    <div>
      <button type="button" disabled={pending} aria-pressed={checkedIn} aria-label={`Checked in: ${attendee.name || attendee.contact}`}
        onClick={() => startTransition(async () => {
          setFailed(!await setCheckedIn(eventId, attendee.registration_id, !checkedIn).catch(() => false));
        })}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-60 ${checkedIn ?
          "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-brand-600 bg-brand-600 text-white hover:bg-brand-700"}`}>
        {checkedIn && <Icon name="check" className="size-3.5" />} {checkedIn ? "Checked in" : "Check in"}
      </button>
      {failed && <p role="alert" className="mt-1 text-red-600">Not saved. Try again.</p>}
    </div>
  );
}
