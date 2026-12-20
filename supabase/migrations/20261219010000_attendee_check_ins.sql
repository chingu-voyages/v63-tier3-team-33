alter table public.attendees add column checked_in_at timestamptz;

-- Existing attendee policies keep check-ins limited to the event's owner.
grant update (checked_in_at) on public.attendees to authenticated;
