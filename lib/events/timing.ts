type EventStart = { event_date: string; event_time: string };
export type TimingErrors = { endedAt?: string; startOffset?: string };

export function validateEventEnd(endedAt: string, startOffset: string, event: EventStart, now: Date): TimingErrors {
  const errors: TimingErrors = {};
  const end = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(endedAt)
    ? new Date(`${endedAt}:00Z`) : new Date(NaN);
  const offset = /^([+-])(\d{2}):([0-5]\d)$/.exec(startOffset);
  const hours = offset ? Number(offset[2]) : 0;
  const minutes = offset ? Number(offset[3]) : 0;
  const validOffset = !!offset && hours <= 14 && (hours !== 14 || minutes === 0);
  if (!validOffset) errors.startOffset = "Enter the event start's UTC offset, for example -05:00 or +00:00.";
  const offsetMinutes = offset ? (hours * 60 + minutes) * (offset[1] === "+" ? 1 : -1) : 0;
  const time = /^\d{2}:\d{2}$/.test(event.event_time) ? `${event.event_time}:00` : event.event_time;
  const start = Date.parse(`${event.event_date}T${time}Z`) - offsetMinutes * 60000;
  if (!Number.isFinite(end.getTime()) || end.toISOString().slice(0, 16) !== endedAt ||
      end.getTime() > now.getTime() || !Number.isFinite(start) || (validOffset && end.getTime() < start)) {
    errors.endedAt = "Enter the actual end time in UTC, after the event began and no later than now.";
  }
  return errors;
}
