"use client";

import { useState } from "react";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import { filterAttendees, type Attendee } from "@/lib/attendees/rules";
import { AttendeeForm } from "./attendee-form";

export function AttendeeList({ eventId, attendees }: { eventId: string; attendees: Attendee[] }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState("");
  const matches = filterAttendees(attendees, query);
  return (
    <section className="space-y-5 rounded-2xl border border-line-strong bg-white p-5 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-primary">Attendees ({attendees.length})</h2>
      <AttendeeForm eventId={eventId} onSaved={() => setQuery("")} />
      <input type="search" aria-label="Search attendees" placeholder="Search by name or registration ID"
        value={query} onChange={(e) => setQuery(e.target.value)} className={`${controlClass} h-11 px-4`} />
      <ul className="divide-y divide-line text-sm text-primary-light">
        {matches.map((attendee) => {
          const { registration_id: id, name, contact, source } = attendee;
          const open = editing === id;
          return <li key={id} className="space-y-4 py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 break-words">
                <p className="font-semibold text-primary">{name}</p>
                <p>{id} · {contact}{source && ` · ${source}`}</p>
              </div>
              <button type="button" aria-expanded={open} aria-label={`${open ? "Cancel editing" : "Edit"} ${name}`}
                onClick={() => setEditing(open ? "" : id)} className="font-medium text-brand-700 hover:underline">
                {open ? "Cancel" : "Edit"}
              </button>
            </div>
            {open && <AttendeeForm eventId={eventId} attendee={attendee} onSaved={() => setEditing("")} />}
          </li>;
        })}
      </ul>
      <p role="status" className="text-sm text-primary-light">
        {!matches.length && (attendees.length ? `No attendees match “${query.trim()}”.` : "No attendees yet. Add your first one above.")}
      </p>
    </section>
  );
}
