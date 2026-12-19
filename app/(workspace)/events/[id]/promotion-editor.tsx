"use client";

import { useState, useTransition } from "react";
import { FormAlert } from "@/app/(auth)/_components/form";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import type { PromotionDraft } from "@/lib/promotion/drafts";
import { requestRevision } from "./promotion-action";

const sections = [
  { name: "subject", label: "Email subject", rows: 2 },
  { name: "email", label: "Email body", rows: 14 },
  { name: "social", label: "Social caption", rows: 10 },
] as const;
const buttonClass = "rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60";

export function PromotionEditor({ initial, generating }: { initial: PromotionDraft; generating: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [copied, setCopied] = useState("");
  const [message, setMessage] = useState("");
  const [instruction, setInstruction] = useState("");
  const [revising, startRevision] = useTransition();
  const busy = generating || revising;

  function revise(request: string) {
    startRevision(async () => {
      try {
        const result = await requestRevision(draft, request);
        if (result.draft) {
          setDraft(result.draft);
          setCopied("");
          setInstruction("");
        }
        setMessage(result.message ?? "");
      } catch {
        setMessage("We couldn't revise the draft. Your edits are still here; please try again.");
      }
    });
  }

  async function copy(name: (typeof sections)[number]["name"]) {
    try {
      await navigator.clipboard.writeText(draft[name]);
      setCopied(name);
      setMessage("");
    } catch {
      setMessage("We couldn't copy the text. Select it and copy it manually.");
    }
  }

  return (
    <div className="space-y-4">
      <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">Review before sharing</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">{draft.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
      </div>
      {sections.map(({ name, label, rows }) => <div key={name} className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor={`draft-${name}`} className="text-sm font-semibold text-primary">{label}</label>
          <button type="button" aria-label={`Copy ${label.toLowerCase()}`} disabled={!draft[name]} onClick={() => copy(name)} className={buttonClass}>
            {copied === name ? "Copied" : "Copy"}
          </button>
        </div>
        <textarea id={`draft-${name}`} rows={rows} maxLength={5000} readOnly={busy} value={draft[name]}
          onChange={(e) => { setDraft({ ...draft, [name]: e.target.value }); setCopied(""); }}
          className={`${controlClass} resize-y px-4 py-3`} />
      </div>)}
      <FormAlert>{message}</FormAlert>
      <form onSubmit={(e) => { e.preventDefault(); revise(instruction); }} className="flex flex-wrap gap-3">
        {["Make it shorter", "Make it friendlier"].map((request) =>
          <button key={request} type="button" disabled={busy} onClick={() => revise(request)} className={buttonClass}>{request}</button>)}
        <input aria-label="Revision request" placeholder="Or describe a change, e.g. Sound more formal" required maxLength={300}
          value={instruction} onChange={(e) => setInstruction(e.target.value)} className={`${controlClass} h-11 flex-1 basis-60 px-4`} />
        <button disabled={busy} className={buttonClass}>{revising ? "Revising..." : "Revise"}</button>
      </form>
      <p className="text-sm text-primary-light">Revisions send your current copy and request to Google Gemini. Unedited event detail lines are not sent and stay as they are.</p>
    </div>
  );
}
