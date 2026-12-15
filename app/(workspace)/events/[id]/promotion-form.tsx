"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FieldError, FormAlert } from "@/app/(auth)/_components/form";
import { controlClass, Label } from "@/app/onboarding/_components/form-controls";
import { generatePromotion, type PromotionState } from "./promotion-action";

const fields = [
  { name: "audience", label: "Target audience", placeholder: "e.g. Local creative professionals" },
  { name: "purpose", label: "Event purpose", placeholder: "e.g. Connect and share ideas" },
  { name: "tone", label: "Tone", placeholder: "e.g. Warm and upbeat" },
  { name: "callToAction", label: "Call to action", placeholder: "e.g. Register for the event" },
  { name: "registrationLink", label: "Registration link", placeholder: "https://example.com/register" },
] as const;

export function PromotionForm({ eventId }: { eventId: string }) {
  const [values, setValues] = useState({ audience: "", purpose: "", tone: "", callToAction: "", registrationLink: "", consent: false });
  const [state, action, pending] = useActionState<PromotionState, FormData>(generatePromotion.bind(null, eventId), {});
  return (
    <section className="space-y-5 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      <div>
        <p className="text-sm font-semibold text-brand-700">AI promotion</p>
        <h2 className="mt-1 text-xl font-bold text-primary">Create promotional drafts</h2>
        <p className="mt-2 text-sm text-primary-light">Create an email invitation and a social post using your event details.</p>
      </div>
      <p className="text-sm text-primary-light">Your brief is sent to Google Gemini. Google may use free-tier submissions to improve its products, and human reviewers may process them. Do not include sensitive, personal or confidential information.</p>
      <p className="text-sm text-primary-light">The registration link and drafts are not saved. Review all AI-generated copy before sharing.</p>
      <p className="text-sm text-primary-light">Use the event details and registration link fields for event dates, times and links; keep them out of the promotional brief.</p>
      <form action={action} noValidate className="space-y-5">
        <FormAlert>{state.message}</FormAlert>
        {state.errors?.event && <div role="alert" className="text-sm text-red-700">{state.errors.event} <Link href={`/events/${eventId}/edit`} className="underline">Edit event</Link></div>}
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => {
            const error = state.errors?.[field.name];
            return (
              <div key={field.name} className={field.name === "registrationLink" ? "sm:col-span-2" : ""}>
                <Label htmlFor={`promotion-${field.name}`} required>{field.label}</Label>
                <input id={`promotion-${field.name}`} name={field.name}
                  type={field.name === "registrationLink" ? "url" : "text"} required
                  maxLength={field.name === "registrationLink" ? 500 : 300} placeholder={field.placeholder}
                  value={values[field.name]} onChange={(e) => setValues({ ...values, [field.name]: e.target.value })}
                  aria-invalid={error ? true : undefined} aria-describedby={error ? `promotion-${field.name}-error` : undefined}
                  className={`${controlClass} h-11 px-4`} />
                <FieldError id={`promotion-${field.name}-error`}>{error}</FieldError>
              </div>
            );
          })}
        </div>
        <label className="flex items-start gap-2 text-sm text-primary">
          <input type="checkbox" name="consent" required className="mt-1" checked={values.consent}
            onChange={(e) => setValues({ ...values, consent: e.target.checked })}
            aria-invalid={state.errors?.consent ? true : undefined}
            aria-describedby={state.errors?.consent ? "promotion-consent-error" : undefined} />
          <span>I am authorized to share this brief with Google for draft generation.</span>
        </label>
        <FieldError id="promotion-consent-error">{state.errors?.consent}</FieldError>
        <button type="submit" disabled={pending} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {pending ? "Generating drafts..." : "Generate drafts"}
        </button>
        {pending && <p role="status" className="text-sm text-primary-light">Generating drafts, please wait...</p>}
      </form>
      <div aria-live="polite">
        {(state.draft || state.rawText) && <p className="mb-4 text-sm text-primary-light">
          {state.stale ? "Showing the previous response; your latest request did not generate new copy." :
            "This response uses the last submitted brief. Changes above require a new generation."}
        </p>}
        {state.draft && <div role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Review before sharing</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">{state.draft.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
        </div>}
        {state.draft && <div className="grid gap-4 lg:grid-cols-2">
          <article className="space-y-3 rounded-xl border border-brand-200 bg-brand-50 p-5">
            <h3 className="font-bold text-primary">Email invitation</h3>
            <div><p className="text-xs font-semibold uppercase text-brand-700">Subject</p><p className="mt-1 text-sm text-primary">{state.draft.subject || "Not generated."}</p></div>
            <div><p className="text-xs font-semibold uppercase text-brand-700">Email body</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-primary">{state.draft.email || "Not generated."}</p></div>
          </article>
          <article className="space-y-3 rounded-xl border border-brand-200 bg-brand-50 p-5">
            <h3 className="font-bold text-primary">Social media post</h3>
            <p className="whitespace-pre-wrap break-words text-sm text-primary">{state.draft.social || "Not generated."}</p>
          </article>
        </div>}
        {state.rawText && <section className="mt-4 space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-5">
          <h3 className="font-bold text-primary">Returned AI text (not ready to share)</h3>
          <p className="whitespace-pre-wrap break-words text-sm text-primary">{state.rawText}</p>
          <h4 className="font-semibold text-primary">Confirmed event details</h4>
          <p className="whitespace-pre-wrap break-words text-sm text-primary">{state.confirmedFacts}</p>
          <h4 className="font-semibold text-primary">Requested call to action</h4>
          <p className="whitespace-pre-wrap break-words text-sm text-primary">{state.requestedAction}</p>
        </section>}
      </div>
    </section>
  );
}
