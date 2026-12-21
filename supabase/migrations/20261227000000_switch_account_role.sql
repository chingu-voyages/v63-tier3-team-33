-- Organizer / guest view switching.
--
-- profiles.role stays the ACTIVE role: has_role(), every RLS policy and the
-- app's requireUser() keep reading it unchanged. What changes is that a regular
-- account may now flip its own role between 'manager' and 'guest' at any time
-- (from the avatar menu, or by picking the other account type at sign-in).
--
-- Still never self-service:
--   - becoming or leaving 'admin' (SQL only, see docs/auth_setup.md)
--   - switching a guest trial account (trials are throwaway organizer demos)
--   - switching before a new Google user has picked a type (choose_account_type)
--   - switching a disabled account or from a session older than its disable
--
-- The role is stored per account, not per session, so a switch applies on every
-- device the person is signed in on.

create function public.switch_own_role(target public.app_role)
returns boolean
language plpgsql
volatile
security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null
    or not public.is_account_active()
    or (select public.trial_access_status()) <> 'regular'
    or target is null
    or target not in ('manager', 'guest') then
    return false;
  end if;

  update public.profiles
  set role = target
  where id = (select auth.uid())
    and role_chosen
    and role in ('manager', 'guest');

  return found;
end;
$$;

revoke all on function public.switch_own_role(public.app_role) from public, anon, authenticated;
grant execute on function public.switch_own_role(public.app_role) to authenticated;

-- An organizer who switches to guest view still owns their events, so those
-- events must stay joinable. Only organizers (or admins) can create events, so
-- the owner's CURRENT role no longer says anything; disabled and trial owners
-- are still excluded.
create or replace function public.open_event_ids()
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
    and not p.is_disabled
    and u.raw_app_meta_data -> 'trial' is distinct from 'true'::jsonb;
$$;

-- Same reason: an invite QR code keeps working while its owner is in guest view.
create or replace function public.claim_event_invite(invite uuid)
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
