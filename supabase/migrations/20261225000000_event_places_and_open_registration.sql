-- City search for events, and guest self-registration for open events.
--
-- 1. An event may name the city it happens in, picked from a place search, with
--    its coordinates. Guests use these to find events near a city. Online events
--    and events saved before this migration have no city.
-- 2. An organizer's Event Settings choose "open" or "invite_only" registration.
--    Upcoming events of "open" organizers can be found and joined by guests.
--    Organizers who never saved Event Settings, trial accounts and disabled
--    accounts are treated as invite only.
-- 3. public.guest_events() replaces public.my_invited_events(): the events a guest
--    is registered for (any date) plus the open ones they can still join.
-- 4. public.register_for_event() adds the guest to the attendee list, which also
--    gives them a ticket through public.my_attendee_tickets().
--
-- Guests still cannot read public.events or public.attendees directly.

alter table public.events
  add column place_name text check (place_name is null or char_length(btrim(place_name)) between 1 and 200),
  add column latitude double precision check (latitude is null or latitude between -90 and 90),
  add column longitude double precision check (longitude is null or longitude between -180 and 180),
  add constraint events_place_complete check (
    (place_name is null and latitude is null and longitude is null)
    or (place_name is not null and latitude is not null and longitude is not null)
  );

create index events_date_idx on public.events (event_date);

-- Internal: upcoming events whose organizer chose open registration.
create function public.open_event_ids()
returns setof uuid
language sql
stable
security definer set search_path = ''
as $$
  select e.id
  from public.events e
  join public.organisations o on o.owner_id = e.owner_id
  join public.profiles p on p.id = e.owner_id
  join auth.users u on u.id = e.owner_id
  where o.event_settings ->> 'registration' = 'open'
    and e.event_date >= (statement_timestamp() at time zone 'utc')::date
    and p.role in ('manager', 'admin')
    and not p.is_disabled
    and u.raw_app_meta_data -> 'trial' is distinct from 'true'::jsonb;
$$;

revoke all on function public.open_event_ids() from public, anon, authenticated;

drop function if exists public.my_invited_events();

-- Registered events use the ticket matching rules in public.my_attendee_tickets()
-- (guest role, confirmed email, not anonymous, case- and space-insensitive).
create function public.guest_events()
returns table (
  id uuid, name text, event_date date, event_time time without time zone,
  location text, description text, category text, place_name text,
  latitude double precision, longitude double precision, organiser text,
  registered boolean, open_registration boolean
)
language sql
stable
security definer set search_path = ''
as $$
  with mine as (select distinct t.event_id from public.my_attendee_tickets() t),
  joinable as (select j.id from public.open_event_ids() j(id))
  select e.id, e.name, e.event_date, e.event_time, e.location, e.description, e.category,
    e.place_name, e.latitude, e.longitude, coalesce(o.brand_name, o.name, ''),
    e.id in (select event_id from mine), e.id in (select j.id from joinable j)
  from public.events e
  left join public.organisations o on o.owner_id = e.owner_id
  where (select public.trial_access_status()) in ('active', 'regular')
    and (select public.has_role('guest'))
    and (e.id in (select event_id from mine) or e.id in (select j.id from joinable j))
  order by e.event_date, e.event_time, e.id;
$$;

revoke all on function public.guest_events() from public, anon, authenticated;
grant execute on function public.guest_events() to authenticated;

-- Adds the signed-in guest to an open event's attendee list, using their profile
-- name and confirmed account email. Registering again returns the existing
-- registration. Returns null when the guest or the event is not eligible.
create function public.register_for_event(target_event uuid)
returns text
language plpgsql
volatile
security definer set search_path = ''
as $$
declare
  guest_email text;
  guest_name text;
  existing text;
  created text;
begin
  if (select auth.uid()) is null
    or (select public.trial_access_status()) not in ('active', 'regular')
    or not (select public.has_role('guest')) then
    return null;
  end if;

  select lower(btrim(u.email)), btrim(p.full_name) into guest_email, guest_name
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and coalesce(u.is_anonymous, false) = false;
  if guest_email is null or guest_email = '' or char_length(guest_email) > 250
    or guest_name is null or guest_name = '' then
    return null;
  end if;

  if target_event is null or target_event not in (select j.id from public.open_event_ids() j(id)) then
    return null;
  end if;

  -- Serialize repeat clicks so one guest gets one registration per event.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_event::text || ' ' || guest_email, 0));

  select a.registration_id into existing
  from public.attendees a
  where a.event_id = target_event and lower(btrim(a.contact)) = guest_email
  order by a.created_at, a.registration_id
  limit 1;
  if existing is not null then return existing; end if;

  insert into public.attendees (event_id, name, contact, source)
  values (target_event, left(guest_name, 150), guest_email, 'Self-registration')
  returning registration_id into created;
  return created;
end;
$$;

revoke all on function public.register_for_event(uuid) from public, anon, authenticated;
grant execute on function public.register_for_event(uuid) to authenticated;
