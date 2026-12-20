"use client";

import { useRef, useState } from "react";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import { createSuggestionCache, MAX_EVENT_BRIEF } from "@/lib/events/suggestions";
import type { EventInput } from "@/lib/events/rules";
import { suggestEvent } from "../suggestion-action";

export function EventSuggestions({ initiallyOpen }: {
  onApply: (field: keyof EventInput, value: string) => void;
  initiallyOpen: boolean;
}) {
  const [brief, setBrief] = useState("");
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [suggestions, setSuggestions] = useState<EventInput | null>(null);
  const [submittedBrief, setSubmittedBrief] = useState("");
  const cache = useRef(createSuggestionCache());

  async function generate() {
    if (!brief.trim() || brief.length > MAX_EVENT_BRIEF) {
      setMessage(`Enter a brief of up to ${MAX_EVENT_BRIEF.toLocaleString("en-US")} characters.`);
      return;
    }
    if (!consent) {
      setMessage("Confirm that you can share the brief with Google.");
      return;
    }
    setPending(true);
    setMessage("");
    try {
      const result = await cache.current(brief, () => suggestEvent(brief, consent));
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setSuggestions(result.suggestions);
      setSubmittedBrief(brief.trim());
    } catch (error) {
      console.error("[event suggestions] Request failed.", error);
      setMessage("We couldn't generate suggestions. Please try again.");
    } finally {
      setPending(false);
    }
  }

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
      <button type="button" onClick={generate} disabled={pending}
        className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "Generating suggestions..." : "Generate suggestions"}
      </button>
      {pending && <p role="status" className="text-sm text-primary-light">Generating suggestions, please wait...</p>}
      {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
      {suggestions && <p role="status">Suggestions are ready for {submittedBrief}.</p>}
    </div>
  </details>;
}
