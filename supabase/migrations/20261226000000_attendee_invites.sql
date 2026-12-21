-- Organizer invites.
--
-- 1. An attendee's name is optional. A blank name is shown as the guest's
--    profile name on their ticket, and as their contact in the organizer's list.
-- 2. Every event has an invite QR code token. The token is MULTI-USE: anyone who
--    scans it and signs in as a guest claims a spot (once per confirmed email).
--    The organizer can regenerate it, which invalidates every earlier QR code.
-- 3. Invite claims work for any event its owner has, including "invite_only"
--    events: the QR code is itself an organizer invite. Guests cannot find or
--    join invite-only events any other way (see public.open_event_ids()).
--
-- Only the event owner can read events.invite_token (row-level security); guests
-- cannot read public.events or public.attendees.

alter table public.attendees drop constraint attendees_name_check;
alter table public.attendees add constraint attendees_name_check check (char_length(btrim(name)) <= 150);

create or replace function public.my_attendee_tickets()
returns table (
  registration_id text, event_id uuid, attendee_name text, qr_token uuid,
  event_name text, event_date date, event_time time without time zone,
  location text, checked_in_at timestamptz, primary_color text,
  secondary_color text, logo_path text
)
language sql
stable
security definer set search_path = ''
as $$
  select a.registration_id, e.id,
    coalesce(nullif(btrim(a.name), ''), nullif(btrim(p.full_name), ''), btrim(u.email)),
    a.qr_token, e.name, e.event_date,
    e.event_time, e.location, a.checked_in_at, coalesce(e.qr_primary_color, o.primary_color),
    coalesce(e.qr_secondary_color, o.secondary_color), coalesce(e.qr_logo_path, o.logo_path)
  from auth.users u
  join public.profiles p on p.id = u.id and p.role = 'guest'
  join public.attendees a on lower(btrim(a.contact)) = lower(btrim(u.email))
  join public.events e on e.id = a.event_id
  left join public.organisations o on o.owner_id = e.owner_id
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and u.email is not null
    and coalesce(u.is_anonymous, false) = false
  order by e.event_date, e.event_time, a.registration_id;
$$;

alter table public.events
  add column invite_token uuid not null default gen_random_uuid();

create unique index events_invite_token_idx on public.events (invite_token);

-- Replaces the event's invite token and returns the new one. Owner only.
create function public.rotate_event_invite(target_event uuid)
returns uuid
language plpgsql
volatile
security definer set search_path = ''
as $$
declare
  fresh uuid;
begin
  if (select auth.uid()) is null
    or not ((select public.has_role('manager')) or (select public.is_admin())) then
    return null;
  end if;
  update public.events set invite_token = gen_random_uuid()
  where id = target_event and owner_id = (select auth.uid())
  returning invite_token into fresh;
  return fresh;
end;
$$;

revoke all on function public.rotate_event_invite(uuid) from public, anon, authenticated;
grant execute on function public.rotate_event_invite(uuid) to authenticated;

-- Adds the signed-in guest to the event that owns the invite token, using their
-- profile name and confirmed account email. Claiming again returns the existing
-- registration. Returns null when the guest or the invite is not eligible.
create function public.claim_event_invite(invite uuid)
returns text
language plpgsql
volatile
security definer set search_path = ''
as $$
declare
  guest_email text;
  guest_name text;
  target_event uuid;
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

  select e.id into target_event
  from public.events e
  join public.profiles op on op.id = e.owner_id
  join auth.users ou on ou.id = e.owner_id
  where e.invite_token = invite
    and invite is not null
    and op.role in ('manager', 'admin')
    and not op.is_disabled
    and ou.raw_app_meta_data -> 'trial' is distinct from 'true'::jsonb;
  if target_event is null then return null; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(target_event::text || ' ' || guest_email, 0));

  select a.registration_id into existing
  from public.attendees a
  where a.event_id = target_event and lower(btrim(a.contact)) = guest_email
  order by a.created_at, a.registration_id
  limit 1;
  if existing is not null then return existing; end if;

  insert into public.attendees (event_id, name, contact, source)
  values (target_event, left(guest_name, 150), guest_email, 'Invite QR code')
  returning registration_id into created;
  return created;
end;
$$;

revoke all on function public.claim_event_invite(uuid) from public, anon, authenticated;
grant execute on function public.claim_event_invite(uuid) to authenticated;
