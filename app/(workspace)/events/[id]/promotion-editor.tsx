"use client";

import { useState } from "react";
import { FormAlert } from "@/app/(auth)/_components/form";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import type { PromotionDraft } from "@/lib/promotion/drafts";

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
        <textarea id={`draft-${name}`} rows={rows} maxLength={5000} readOnly={generating} value={draft[name]}
          onChange={(e) => { setDraft({ ...draft, [name]: e.target.value }); setCopied(""); }}
          className={`${controlClass} resize-y px-4 py-3`} />
      </div>)}
      <FormAlert>{message}</FormAlert>
    </div>
  );
}
