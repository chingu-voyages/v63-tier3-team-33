export type AttendeeInput = { name: string; contact: string; source: string };
export type Attendee = AttendeeInput & { registration_id: string; checked_in_at: string | null };

export const SOURCE_OPTIONS = ["Email", "Social Media", "Referral", "Search", "Other"] as const;
export const UNKNOWN_SOURCE = "Unknown";
export type SourceLabel = (typeof SOURCE_OPTIONS)[number] | typeof UNKNOWN_SOURCE;

const optionFor = (value: string) => SOURCE_OPTIONS.find((option) => option.toLowerCase() === value.trim().toLowerCase());

// Older registrations stored free text, so anything outside the list is reported as Other.
export function sourceLabel(value: string): SourceLabel {
  if (/^(unknown)?$/i.test(value.trim())) return UNKNOWN_SOURCE;
  return optionFor(value) ?? "Other";
}

/** A null source means the submitted value isn't one of the listed options. */
export function readAttendeeForm(form: FormData): Omit<AttendeeInput, "source"> & { source: string | null } {
  const field = (name: keyof AttendeeInput) => String(form.get(name) ?? "").trim();
  const source = field("source");
  return { name: field("name"), contact: field("contact"), source: source ? optionFor(source) ?? null : UNKNOWN_SOURCE };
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
  const totals = new Map<SourceLabel, { name: SourceLabel; registrations: number; checkIns: number }>();
  for (const { source, checked_in_at } of attendees) {
    const name = sourceLabel(source);
    const total = totals.get(name) ?? { name, registrations: 0, checkIns: 0 };
    total.registrations += 1;
    if (checked_in_at) total.checkIns += 1;
    totals.set(name, total);
  }
  return [...totals.values()].sort((a, b) => b.registrations - a.registrations || a.name.localeCompare(b.name));
}
