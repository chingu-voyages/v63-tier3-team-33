"use client";

import { useEffect, useState } from "react";
import { RESEND_COOLDOWN_SECONDS, formatCountdown } from "@/lib/auth/rules";

export function ResendControl({ sentAt, pending }: { sentAt: number; pending: boolean }) {
  const [now, setNow] = useState(sentAt);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const secondsLeft = Math.max(0, RESEND_COOLDOWN_SECONDS - (now - sentAt) / 1000);
  const waiting = secondsLeft > 0;

  return (
    <>
      {waiting && (
        <span className="text-xs font-semibold tracking-wide text-[#645d70]">
          Resend code in <span className="text-brand-deep tabular-nums">{formatCountdown(secondsLeft)}</span>
          <span aria-hidden="true" className="px-1.5 text-[#ccc3d8]">•</span>
        </span>
      )}
      <button
        type="submit"
        disabled={waiting || pending}
        className="text-xs font-bold tracking-wide text-brand-deep hover:underline disabled:cursor-not-allowed disabled:text-[#b8b0c4] disabled:no-underline"
      >
        {pending ? "Sending…" : "Resend Now"}
      </button>
    </>
  );
}
