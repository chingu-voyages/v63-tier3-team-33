"use client";

import { useState, useTransition } from "react";
import { FormAlert } from "@/app/(auth)/_components/form";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import type { PromotionDraft } from "@/lib/promotion/drafts";
import { requestRevision } from "./promotion-action";

const cards = [
  { title: "Email Invitation", description: "A ready-to-edit email to drive registrations.", sections: [
    { name: "subject", label: "Email subject", rows: 1 }, { name: "email", label: "Email body", rows: 13 }] },
  { title: "Social Media Post", description: "A short caption to share on your channels.", sections: [
    { name: "social", label: "Social caption", rows: 9 }] },
] as const;
const tunings = [["⚡", "Make it punchier"], ["😊", "Make it friendlier"], ["✂️", "Make it shorter"]] as const;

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

  async function copy(name: "subject" | "email" | "social") {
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
      {cards.map(({ title, description, sections }) => <article key={title} className="space-y-4 rounded-2xl border border-line-strong bg-white p-5 shadow-sm">
        <div>
          <h3 className="flex flex-wrap items-center gap-2 font-bold text-primary">{title}
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">✓ AI Generated</span></h3>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {sections.map(({ name, label, rows }) => <div key={name} className="space-y-1.5">
          <div className="flex items-center gap-3 text-xs font-semibold">
            <label htmlFor={`draft-${name}`} className="mr-auto text-slate-700">{label}</label>
            <span className="text-slate-500">{draft[name].length.toLocaleString("en-US")} / 5,000</span>
            <button type="button" aria-label={`Copy ${label.toLowerCase()}`} disabled={!draft[name]} onClick={() => copy(name)}
              className="rounded-lg bg-slate-200/80 px-4 py-2 text-slate-800 hover:bg-slate-200 disabled:opacity-60">{copied === name ? "Copied" : "Copy"}</button>
          </div>
          <textarea id={`draft-${name}`} rows={rows} maxLength={5000} readOnly={busy} value={draft[name]}
            onChange={(e) => { setDraft({ ...draft, [name]: e.target.value }); setCopied(""); }}
            className={`${controlClass} resize-y border-slate-300 px-4 py-3 leading-relaxed`} />
        </div>)}
      </article>)}
      <FormAlert>{message}</FormAlert>
      <form onSubmit={(e) => { e.preventDefault(); revise(instruction); }}
        className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/50 p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <p className="mr-auto font-bold text-slate-800">Quick AI Tuning:</p>
          {tunings.map(([icon, request]) => <button key={request} type="button" disabled={busy} onClick={() => revise(request)}
            className="rounded-md border border-brand-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-brand-50 disabled:opacity-60">
            <span aria-hidden="true">{icon}</span> {request}</button>)}
        </div>
        <div className="flex gap-2">
          <input aria-label="Revision request" placeholder="Or describe a change, e.g. Sound more formal" required maxLength={300}
            value={instruction} onChange={(e) => setInstruction(e.target.value)} className={`${controlClass} h-10 min-w-0 px-4`} />
          <button disabled={busy} className="rounded-lg bg-brand-600 px-5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{revising ? "Revising..." : "Revise"}</button>
        </div>
      </form>
      <p className="text-sm text-primary-light">Revisions send your current copy and request to Google Gemini. Unedited event detail lines are not sent and stay as they are.</p>
    </div>
  );
}
