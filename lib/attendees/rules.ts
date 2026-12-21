export type AttendeeInput = { name: string; contact: string; source: string };
export type Attendee = AttendeeInput & { registration_id: string; checked_in_at: string | null };

export function readAttendeeForm(form: FormData): AttendeeInput {
  const field = (name: keyof AttendeeInput) => String(form.get(name) ?? "").trim();
  return { name: field("name"), contact: field("contact"), source: field("source") };
}

export const ATTENDEE_MESSAGES = { contactMissing: "Enter contact details." } as const;

/** The name shown in the attendee list: the typed name, otherwise the contact (email). */
export function attendeeLabel(attendee: Pick<Attendee, "name" | "contact">): string {
  return attendee.name.trim() || attendee.contact.trim();
}

export function filterAttendees(attendees: Attendee[], query: string): Attendee[] {
  const term = query.trim().toLowerCase();
  return attendees.filter((a) => [a.name, a.registration_id].some((value) => value.toLowerCase().includes(term)));
}

export function turnoutBySource(attendees: Pick<Attendee, "source" | "checked_in_at">[]) {
  const totals = new Map<string, { name: string; registrations: number; checkIns: number }>();
  for (const { source, checked_in_at } of attendees) {
    const name = /^(unknown)?$/i.test(source.trim()) ? "Unknown" : source.trim();
    const total = totals.get(name.toLowerCase()) ?? { name, registrations: 0, checkIns: 0 };
    total.registrations += 1;
    if (checked_in_at) total.checkIns += 1;
    totals.set(name.toLowerCase(), total);
  }
  return [...totals.values()].sort((a, b) => b.registrations - a.registrations || a.name.localeCompare(b.name));
}
