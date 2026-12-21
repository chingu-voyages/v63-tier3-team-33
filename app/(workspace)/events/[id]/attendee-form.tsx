"use client";

import { useActionState } from "react";
import { FormAlert } from "@/app/(auth)/_components/form";
import { controlClass, Label } from "@/app/onboarding/_components/form-controls";
import type { Attendee } from "@/lib/attendees/rules";
import { submitAttendee, type AttendeeState } from "./attendee-action";

const fields = [
  { name: "contact", label: "Contact details", placeholder: "Guest's email address", required: true, maxLength: 250 },
  { name: "name", label: "Name (optional)", placeholder: "e.g. Ada Lovelace", required: false, maxLength: 150 },
  { name: "source", label: "Source", placeholder: "e.g. Social media", required: false, maxLength: 100 },
] as const;

export function AttendeeForm({ eventId, attendee, onSaved }: { eventId: string; attendee?: Attendee; onSaved: () => void }) {
  const [state, action, pending] = useActionState(async (_previous: AttendeeState, form: FormData) => {
    const result = await submitAttendee(eventId, attendee?.registration_id, form);
    if (!result.message) onSaved();
    return result;
  }, {});
  return (
    <form action={action} noValidate className="space-y-4">
      <FormAlert>{state.message}</FormAlert>
      <div className="grid gap-4 sm:grid-cols-3">
        {fields.map(({ label, ...field }) => {
          const id = `attendee-${attendee?.registration_id ?? "new"}-${field.name}`;
          return <div key={id}>
            <Label htmlFor={id} required={field.required}>{label}</Label>
            <input {...field} id={id} className={`${controlClass} h-11 px-4`}
              defaultValue={(state.values ?? attendee)?.[field.name]} />
          </div>;
        })}
      </div>
      <button disabled={pending} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "Saving..." : attendee ? "Save changes" : "Add attendee"}
      </button>
    </form>
  );
}
