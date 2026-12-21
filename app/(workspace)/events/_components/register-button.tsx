"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { registerForOpenEvent } from "../register-action";

/** "Register" for an open event; after success, links to the new ticket. */
export function RegisterButton({ eventId, eventName }: { eventId: string; eventName: string }) {
  const [message, setMessage] = useState("");
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (registrationId) {
    return (
      <p role="status" className="text-sm font-semibold text-emerald-700">
        You&apos;re registered. <Link href={`/dashboard/tickets/${registrationId}`} className="text-brand-700 underline">View ticket</Link>
      </p>
    );
  }
  return (
    <div>
      <button type="button" disabled={pending} aria-label={`Register for ${eventName}`}
        onClick={() => startTransition(async () => {
          const result = await registerForOpenEvent(eventId)
            .catch(() => ({ ok: false as const, message: "We couldn't register you. Please try again." }));
          if (result.ok) setRegistrationId(result.registrationId);
          else setMessage(result.message);
        })}
        className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold whitespace-nowrap text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "Registering..." : "Register"}
      </button>
      {message && <p role="alert" className="mt-1 max-w-56 text-xs text-red-600">{message}</p>}
    </div>
  );
}
