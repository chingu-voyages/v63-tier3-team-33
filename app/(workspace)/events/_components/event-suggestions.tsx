"use client";

import { useState } from "react";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import { MAX_EVENT_BRIEF } from "@/lib/events/suggestions";
import type { EventInput } from "@/lib/events/rules";

export function EventSuggestions({ initiallyOpen }: {
  onApply: (field: keyof EventInput, value: string) => void;
  initiallyOpen: boolean;
}) {
  const [brief, setBrief] = useState("");
  const [consent, setConsent] = useState(false);
  const pending = false;
  return <details open={initiallyOpen} className="space-y-4 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
    <summary className="cursor-pointer font-semibold text-primary">Suggest event details with AI</summary>
    <div className="mt-4 space-y-4">
      <p className="text-sm text-primary-light">Your brief is sent to Google Gemini. Google may use free-tier submissions to improve its products, and human reviewers may process them. Do not include sensitive, personal or confidential information.</p>
      <label htmlFor="event-brief" className="block text-sm font-semibold text-primary">Describe your event</label>
      <textarea id="event-brief" rows={3} maxLength={MAX_EVENT_BRIEF} value={brief} disabled={pending}
        onChange={(event) => setBrief(event.target.value)} placeholder="e.g. A workshop for local artists"
        className={`${controlClass} resize-y px-4 py-3`} />
      <label className="flex items-start gap-2 text-sm text-primary">
        <input type="checkbox" checked={consent} disabled={pending} onChange={(event) => setConsent(event.target.checked)} className="mt-1" />
        <span>I am authorized to share this brief with Google for event suggestions.</span>
      </label>
    </div>
  </details>;
}
