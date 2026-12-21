-- Event type, so guests can filter the events they are invited to, plus the
-- guest's own view of those events.

-- The values match EVENT_CATEGORIES in lib/onboarding/event-settings-rules.ts.
-- Events created before this migration become "other" until their organizer
-- edits them.
alter table public.events
  add column category text not null default 'other'
    check (category in ('conference', 'workshop', 'webinar', 'networking', 'trade_show', 'seminar', 'other'));

-- Guests cannot read public.events or public.attendees. This returns only the
-- events whose attendee list holds the caller's confirmed account email. It
-- builds on public.my_attendee_tickets() so the matching rules (guest role,
-- confirmed email, not anonymous, case- and space-insensitive) live in one place.
-- It is security definer, so it repeats the restrictive account and trial checks
-- that protect public.events.
create function public.my_invited_events()
returns table (
  id uuid, name text, event_date date, event_time time without time zone,
  location text, description text, category text
)
language sql
stable
security definer set search_path = ''
as $$
  select e.id, e.name, e.event_date, e.event_time, e.location, e.description, e.category
  from public.events e
  where (select public.is_account_active())
    and (select public.trial_access_status()) in ('active', 'regular')
    and e.id in (select t.event_id from public.my_attendee_tickets() t)
  order by e.event_date, e.event_time, e.id;
$$;

revoke all on function public.my_invited_events() from public, anon, authenticated;
grant execute on function public.my_invited_events() to authenticated;
