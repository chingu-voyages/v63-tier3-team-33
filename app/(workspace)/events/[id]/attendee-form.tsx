"use client";

import { useActionState } from "react";
import { FormAlert } from "@/app/(auth)/_components/form";
import { controlClass, Label } from "@/app/onboarding/_components/form-controls";
import { SOURCE_OPTIONS, sourceLabel, UNKNOWN_SOURCE, type Attendee } from "@/lib/attendees/rules";
import { submitAttendee, type AttendeeState } from "./attendee-action";

const fields = [
  { name: "contact", label: "Contact details", placeholder: "Guest's email address", required: true, maxLength: 250 },
  { name: "name", label: "Name (optional)", placeholder: "e.g. Ada Lovelace", required: false, maxLength: 150 },
] as const;

export function AttendeeForm({ eventId, attendee, onSaved }: { eventId: string; attendee?: Attendee; onSaved: () => void }) {
  const [state, action, pending] = useActionState(async (_previous: AttendeeState, form: FormData) => {
    const result = await submitAttendee(eventId, attendee?.registration_id, form);
    if (!result.message) onSaved();
    return result;
  }, {});
  const values = state.values ?? attendee;
  const idFor = (name: string) => `attendee-${attendee?.registration_id ?? "new"}-${name}`;
  const source = sourceLabel(values?.source ?? "");
  return (
    <form action={action} noValidate className="space-y-4">
      <FormAlert>{state.message}</FormAlert>
      <div className="grid gap-4 sm:grid-cols-3">
        {fields.map(({ label, ...field }) => (
          <div key={field.name}>
            <Label htmlFor={idFor(field.name)} required={field.required}>{label}</Label>
            <input {...field} id={idFor(field.name)} className={`${controlClass} h-11 px-4`} defaultValue={values?.[field.name]} />
          </div>
        ))}
        <div>
          <Label htmlFor={idFor("source")}>Source</Label>
          <select name="source" id={idFor("source")} className={`${controlClass} h-11 px-4`}
            defaultValue={source === UNKNOWN_SOURCE ? "" : source}>
            <option value="">Not specified (saved as Unknown)</option>
            {SOURCE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </div>
      <button disabled={pending} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "Saving..." : attendee ? "Save changes" : "Add attendee"}
      </button>
    </form>
  );
}
