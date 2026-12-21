"use client";

import { Fragment, useState } from "react";
import { Icon } from "@/app/_components/ui/icon";
import { controlClass } from "@/app/onboarding/_components/form-controls";
import { attendeeLabel, filterAttendees, sourceLabel, type Attendee } from "@/lib/attendees/rules";
import { AttendeeForm } from "./attendee-form";
import { CheckInButton } from "./check-in-button";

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
        {matches.length > 0 && <div className="@container overflow-x-auto"><table className="w-full text-left text-xs text-slate-600">
          <thead className="border-b border-line bg-slate-50/60 text-[11px] tracking-wide text-slate-500 uppercase">
            <tr>{["Name", "Contact", "Source", "Registration ID", "Actions"].map((name) => <th key={name} scope="col" className="px-4 py-4 whitespace-nowrap">{name}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {matches.map((attendee) => {
              const { registration_id: id, contact, source } = attendee;
              const name = attendeeLabel(attendee);
              const open = editing === id;
              return <Fragment key={id}>
                <tr>
                  <td className="px-4 py-3.5 font-bold text-primary"><div className="flex min-w-32 items-center gap-3">
                    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700 uppercase">{Array.from(name)[0]}</span>
                    <span className="[overflow-wrap:anywhere]">{name}</span></div></td>
                  <td className="min-w-32 px-4 py-3.5 [overflow-wrap:anywhere]">{contact}</td>
                  <td className="px-4 py-3.5"><span className="inline-block rounded-full bg-brand-100 px-2.5 py-1 font-bold whitespace-nowrap text-brand-700">{sourceLabel(source)}</span></td>
                  <td className="px-4 py-3.5 whitespace-nowrap">{id}</td>
                  <td className="px-4 py-3.5"><div className="flex items-start gap-2"><CheckInButton eventId={eventId} attendee={attendee} /><button type="button" aria-expanded={open} aria-label={`${open ? "Cancel editing" : "Edit"} ${name}`}
                    onClick={() => setEditing(open ? "" : id)} className={buttonClass}>{open ? "Cancel" : "Edit"}</button></div></td>
                </tr>
                {open && <tr><td colSpan={5} className="bg-slate-50/60 p-5"><div className="sticky left-5 w-[calc(100cqw-2.5rem)]">
                  <AttendeeForm eventId={eventId} attendee={attendee} onSaved={() => setEditing("")} /></div></td></tr>}
              </Fragment>;
            })}
          </tbody>
        </table></div>}
        <p role="status" className={`border-line px-5 text-slate-500 ${matches.length ? "border-t py-4 text-xs" : "py-10 text-center text-sm"}`}>
          {matches.length ? `Showing ${matches.length} of ${attendees.length} attendees` :
            attendees.length ? `No attendees match “${query.trim()}”.` : "No attendees yet. Add your first one above."}
        </p>
      </div>
    </section>
  );
}
