export type Turnout = { registrations: number | null; checkIns: number | null };

/** Attendee list counts win; totals entered after the event fill in when there is no list. */
export function turnoutByEvent(
  attendees: { event_id: string; checked_in_at: string | null }[],
  entered: { id: string; registrations: number | null; attendance: number | null }[],
): Record<string, Turnout> {
  const turnout: Record<string, Turnout> = {};
  for (const { event_id: id, checked_in_at } of attendees) {
    const { registrations, checkIns } = turnout[id] ?? { registrations: 0, checkIns: 0 };
    turnout[id] = { registrations: (registrations ?? 0) + 1, checkIns: (checkIns ?? 0) + (checked_in_at ? 1 : 0) };
  }
  for (const { id, registrations, attendance } of entered) turnout[id] ??= { registrations, checkIns: attendance };
  return turnout;
}

export function totalTurnout(turnout: Record<string, Turnout>) {
  const events = Object.values(turnout);
  const complete = events.filter((event) => event.registrations && event.checkIns !== null);
  const sum = (list: Turnout[], key: keyof Turnout) => list.reduce((total, event) => total + (event[key] ?? 0), 0);
  return {
    registrations: sum(events, "registrations"), checkIns: sum(events, "checkIns"),
    rate: complete.length ? Math.round((sum(complete, "checkIns") / sum(complete, "registrations")) * 100) : null,
  };
}
