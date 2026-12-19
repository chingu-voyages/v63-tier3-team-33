export type AttendeeInput = { name: string; contact: string; source: string };
export type Attendee = AttendeeInput & { registration_id: string };

export function readAttendeeForm(form: FormData): AttendeeInput {
  const field = (name: keyof AttendeeInput) => String(form.get(name) ?? "").trim();
  return { name: field("name"), contact: field("contact"), source: field("source") };
}

export function filterAttendees(attendees: Attendee[], query: string): Attendee[] {
  const term = query.trim().toLowerCase();
  return attendees.filter((a) => [a.name, a.registration_id].some((value) => value.toLowerCase().includes(term)));
}
