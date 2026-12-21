-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

-- 1 organizer (open events), 2 guest, 3 admin, 4 trial organizer,
-- 5 Google user who hasn't picked a type, 6 disabled organizer.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, raw_app_meta_data, created_at) values
  ('a4000000-0000-0000-0000-000000000001', 'sr-org@example.test', now(), '{"role":"manager","full_name":"Olu Organizer"}', '{}', now()),
  ('a4000000-0000-0000-0000-000000000002', 'sr-guest@example.test', now(), '{"role":"guest","full_name":"Gina Guest"}', '{}', now()),
  ('a4000000-0000-0000-0000-000000000003', 'sr-admin@example.test', now(), '{"role":"manager","full_name":"Ada Admin"}', '{}', now()),
  ('a4000000-0000-0000-0000-000000000004', 'sr-trial@trial.invalid', now(), '{"role":"manager","full_name":"Trial"}', '{"trial":true}', now()),
  ('a4000000-0000-0000-0000-000000000005', 'sr-google@example.test', now(), '{"full_name":"New"}', '{"provider":"google"}', now()),
  ('a4000000-0000-0000-0000-000000000006', 'sr-off@example.test', now(), '{"role":"manager","full_name":"Off"}', '{}', now());

update public.profiles set role = 'admin' where id = 'a4000000-0000-0000-0000-000000000003';
update public.profiles set is_disabled = true, disabled_at = now() where id = 'a4000000-0000-0000-0000-000000000006';

insert into public.organisations (owner_id, name, type, about, event_settings)
values ('a4000000-0000-0000-0000-000000000001', 'Olu Org', 'other', '', '{"registration":"open"}');
insert into public.events (id, owner_id, name, event_date, event_time, location) values
  ('b4000000-0000-0000-0000-000000000001', 'a4000000-0000-0000-0000-000000000001', 'Open meetup', current_date + 3, '10:00', 'Hall'),
  ('b4000000-0000-0000-0000-000000000002', 'a4000000-0000-0000-0000-000000000001', 'Private dinner', current_date + 3, '19:00', 'Home');

do $$
begin
  if has_function_privilege('anon', 'public.switch_own_role(public.app_role)', 'execute') then
    raise exception 'Anonymous users can switch roles';
  end if;
  if public.switch_own_role('guest') then raise exception 'A call without a user switched a role'; end if;
end $$;

set local role authenticated;

-- Organizer -> guest -> organizer. Their events stay joinable while in guest view.
select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000001', true);
do $$
declare
  invite uuid;
begin
  select invite_token into invite from public.events where id = 'b4000000-0000-0000-0000-000000000002';
  if public.switch_own_role('admin') or public.switch_own_role(null) then
    raise exception 'An organizer switched to admin or nothing';
  end if;
  if not public.switch_own_role('guest') then raise exception 'Organizer could not switch to guest'; end if;
  if not public.has_role('guest') or public.has_role('manager') then raise exception 'Guest view role is wrong'; end if;
  if exists (select 1 from public.events) then raise exception 'Guest view can still read the events table'; end if;
  if public.rotate_event_invite('b4000000-0000-0000-0000-000000000002') is not null then
    raise exception 'Guest view can rotate an invite';
  end if;
  if not exists (select 1 from public.guest_events() where id = 'b4000000-0000-0000-0000-000000000001' and open_registration) then
    raise exception 'Own open event stopped being joinable in guest view';
  end if;
  if public.register_for_event('b4000000-0000-0000-0000-000000000001') is null then
    raise exception 'Guest view could not register for an open event';
  end if;
  if public.claim_event_invite(invite) is null then raise exception 'Guest view could not claim an invite'; end if;
  if (select count(*) from public.my_attendee_tickets()) <> 2 then raise exception 'Guest view tickets are wrong'; end if;

  if not public.switch_own_role('manager') then raise exception 'Guest view could not switch back'; end if;
  if not public.has_role('manager') or (select count(*) from public.events) <> 2 then
    raise exception 'Organizer lost access after switching back';
  end if;
  if exists (select 1 from public.my_attendee_tickets()) then raise exception 'Organizer view lists tickets'; end if;
end $$;

-- A guest-only account can become an organizer.
select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000002', true);
do $$
begin
  -- Separate statements: has_role() is STABLE, so inside the same expression it
  -- would still see the role from before the switch.
  if not public.switch_own_role('manager') then raise exception 'Guest could not become an organizer'; end if;
  if not public.has_role('manager') then raise exception 'Guest switch did not grant organizer access'; end if;
  insert into public.organisations (owner_id, name, type, about)
  values ('a4000000-0000-0000-0000-000000000002', 'Gina Org', 'other', '');
  if not public.switch_own_role('guest') then raise exception 'New organizer could not switch back'; end if;
end $$;

-- Admins, trials, unchosen Google users and disabled accounts never switch.
select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000003', true);
do $$
begin
  if public.switch_own_role('guest') or public.switch_own_role('manager') then raise exception 'An admin switched role'; end if;
  if not public.is_admin() then raise exception 'A refused admin switch changed its role'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000004', true);
do $$
begin
  if public.switch_own_role('guest') then raise exception 'A trial switched role'; end if;
  if not public.has_role('manager') then raise exception 'A refused trial switch changed its role'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000005', true);
do $$
begin
  if public.switch_own_role('manager') then raise exception 'An unchosen Google account skipped choose_account_type'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000006', true);
do $$
begin
  if public.switch_own_role('guest') then raise exception 'A disabled account switched role'; end if;
end $$;

-- The role column itself is still not writable by its owner.
select set_config('request.jwt.claim.sub', 'a4000000-0000-0000-0000-000000000002', true);
do $$
begin
  update public.profiles set role = 'admin' where id = 'a4000000-0000-0000-0000-000000000002';
  if public.is_admin() then raise exception 'A user promoted themselves to admin'; end if;
end $$;

reset role;
do $$
begin
  if (select role from public.profiles where id = 'a4000000-0000-0000-0000-000000000003') <> 'admin'
    or (select role from public.profiles where id = 'a4000000-0000-0000-0000-000000000005') <> 'guest'
    or (select role_chosen from public.profiles where id = 'a4000000-0000-0000-0000-000000000005') then
    raise exception 'A refused switch changed a profile';
  end if;
end $$;

rollback;