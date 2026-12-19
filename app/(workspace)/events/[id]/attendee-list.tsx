"use client";

import { useState } from "react";
import { Icon } from "@/app/_components/ui/icon";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import { filterAttendees, type Attendee } from "@/lib/attendees/rules";
import { AttendeeForm } from "./attendee-form";

const buttonClass = "inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/50 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-50";

export function AttendeeList({ eventId, attendees }: { eventId: string; attendees: Attendee[] }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState("");
  const [adding, setAdding] = useState(!attendees.length);
  const matches = filterAttendees(attendees, query);
  return (
    <section aria-label="Attendees" className="space-y-4">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute top-3.5 left-4 size-4 text-slate-400" />
        <input type="search" aria-label="Search attendees" placeholder="Search attendees by name or registration ID..."
          value={query} onChange={(e) => setQuery(e.target.value)} className={`${controlClass} h-11 pr-4 pl-11`} />
      </div>
      <div className="overflow-hidden rounded-2xl border border-line-strong bg-white shadow-sm">
        <div className="flex items-center gap-2.5 border-b border-line p-5">
          <span className="grid size-7 place-items-center rounded-lg bg-brand-100 text-brand-700"><Icon name="users" className="size-4" /></span>
          <h2 className="mr-auto font-bold text-primary">Attendees <span className="font-normal text-slate-500">({attendees.length.toLocaleString("en-US")})</span></h2>
          <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className={buttonClass}>
            <Icon name={adding ? "close" : "plus"} className="size-3.5" /> {adding ? "Close form" : "New attendee"}
          </button>
        </div>
        {adding && <div className="border-b border-line p-5"><AttendeeForm eventId={eventId} onSaved={() => setQuery("")} /></div>}
      <ul className="px-5 divide-y divide-line text-sm text-primary-light">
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
        <p role="status" className={`border-line px-5 text-slate-500 ${matches.length ? "border-t py-4 text-xs" : "py-10 text-center text-sm"}`}>
          {matches.length ? `Showing ${matches.length} of ${attendees.length} attendees` :
            attendees.length ? `No attendees match “${query.trim()}”.` : "No attendees yet. Add your first one above."}
        </p>
      </div>
    </section>
  );
}
