-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

-- 1 open organizer, 2 invite-only organizer, 3 guest, 4 unconfirmed guest,
-- 5 guest nobody invited, 6 open trial organizer, 7 open organizer (no settings row).
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, raw_app_meta_data, created_at) values
  ('a2000000-0000-0000-0000-000000000001', 'ge-open@example.test', now(), '{"role":"manager","full_name":"Open"}', '{}', now()),
  ('a2000000-0000-0000-0000-000000000002', 'ge-invite@example.test', now(), '{"role":"manager","full_name":"Invite"}', '{}', now()),
  ('a2000000-0000-0000-0000-000000000003', 'ge-guest@example.test', now(), '{"role":"guest","full_name":"Gina Guest"}', '{}', now()),
  ('a2000000-0000-0000-0000-000000000004', 'ge-pending@example.test', null, '{"role":"guest","full_name":"Pending"}', '{}', now()),
  ('a2000000-0000-0000-0000-000000000005', 'ge-new@example.test', now(), '{"role":"guest","full_name":"New"}', '{}', now()),
  ('a2000000-0000-0000-0000-000000000006', 'ge-trial@trial.invalid', now(), '{"role":"manager","full_name":"Trial"}', '{"trial":true}', now()),
  ('a2000000-0000-0000-0000-000000000007', 'ge-unset@example.test', now(), '{"role":"manager","full_name":"Unset"}', '{}', now());

insert into public.organisations (owner_id, name, type, about, brand_name, event_settings) values
  ('a2000000-0000-0000-0000-000000000001', 'Open Org', 'other', '', 'Open Brand', '{"registration":"open"}'),
  ('a2000000-0000-0000-0000-000000000002', 'Invite Org', 'other', '', null, '{"registration":"invite_only"}'),
  ('a2000000-0000-0000-0000-000000000006', 'Trial Org', 'other', '', null, '{"registration":"open"}'),
  ('a2000000-0000-0000-0000-000000000007', 'Unset Org', 'other', '', null, null);

-- e1 open upcoming in Lagos, e2 open past, e3 invite-only upcoming (guest invited),
-- e4 invite-only upcoming (not invited), e5 trial open upcoming, e6 no settings upcoming.
insert into public.events (id, owner_id, name, event_date, event_time, location, category, place_name, latitude, longitude) values
  ('b2000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'Open workshop', current_date + 10, '10:00', 'Lagos Hall', 'workshop', 'Lagos, Lagos, Nigeria', 6.45407, 3.39467),
  ('b2000000-0000-0000-0000-000000000002', 'a2000000-0000-0000-0000-000000000001', 'Open past', current_date - 10, '10:00', 'Lagos Hall', 'seminar', null, null, null),
  ('b2000000-0000-0000-0000-000000000003', 'a2000000-0000-0000-0000-000000000002', 'Invited conference', current_date + 5, '09:00', 'Accra Centre', 'conference', null, null, null),
  ('b2000000-0000-0000-0000-000000000004', 'a2000000-0000-0000-0000-000000000002', 'Private webinar', current_date + 5, '18:00', 'Online', 'webinar', null, null, null),
  ('b2000000-0000-0000-0000-000000000005', 'a2000000-0000-0000-0000-000000000006', 'Trial event', current_date + 5, '18:00', 'Test', 'other', null, null, null),
  ('b2000000-0000-0000-0000-000000000006', 'a2000000-0000-0000-0000-000000000007', 'Unset event', current_date + 5, '18:00', 'Test', 'other', null, null, null);

insert into public.attendees (registration_id, event_id, name, contact) values
  ('GE-TEST-1', 'b2000000-0000-0000-0000-000000000003', 'Gina', ' GE-GUEST@example.test '),
  ('GE-TEST-2', 'b2000000-0000-0000-0000-000000000002', 'Gina', 'ge-guest@example.test'),
  ('GE-TEST-3', 'b2000000-0000-0000-0000-000000000004', 'Not exact', 'ge-guest@example.test extra');

do $$
begin
  if has_function_privilege('anon', 'public.guest_events()', 'execute')
    or has_function_privilege('anon', 'public.register_for_event(uuid)', 'execute') then
    raise exception 'Anonymous users can use guest event functions';
  end if;
  if has_function_privilege('authenticated', 'public.open_event_ids()', 'execute') then
    raise exception 'The internal open event list is callable';
  end if;
  if to_regprocedure('public.my_invited_events()') is not null then
    raise exception 'The replaced function still exists';
  end if;
  begin
    update public.events set place_name = 'Lagos' where id = 'b2000000-0000-0000-0000-000000000002';
    raise exception 'A city without coordinates was accepted';
  exception when check_violation then null;
  end;
  begin
    update public.events set latitude = 91, longitude = 0, place_name = 'X' where id = 'b2000000-0000-0000-0000-000000000002';
    raise exception 'An impossible latitude was accepted';
  exception when check_violation then null;
  end;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000003', true);
do $$
declare
  first_id text;
  second_id text;
begin
  -- Registered events (any date) plus open upcoming events; nothing else.
  if array(select id from public.guest_events() order by id) <> array[
    'b2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002',
    'b2000000-0000-0000-0000-000000000003']::uuid[] then
    raise exception 'Guest sees the wrong events: %', array(select name from public.guest_events());
  end if;
  if not exists (select 1 from public.guest_events() where id = 'b2000000-0000-0000-0000-000000000001'
      and open_registration and not registered and organiser = 'Open Brand' and place_name = 'Lagos, Lagos, Nigeria'
      and latitude = 6.45407 and category = 'workshop') then
    raise exception 'Open event details are wrong';
  end if;
  if not exists (select 1 from public.guest_events() where id = 'b2000000-0000-0000-0000-000000000003'
      and registered and not open_registration and organiser = 'Invite Org') then
    raise exception 'Invited event details are wrong';
  end if;
  if exists (select 1 from public.guest_events() where id = 'b2000000-0000-0000-0000-000000000002' and open_registration) then
    raise exception 'A past event is open for registration';
  end if;
  if exists (select 1 from public.events) or exists (select 1 from public.attendees) then
    raise exception 'Guest can read the events or attendees table';
  end if;

  -- Only open upcoming events can be joined.
  if public.register_for_event('b2000000-0000-0000-0000-000000000004') is not null
    or public.register_for_event('b2000000-0000-0000-0000-000000000002') is not null
    or public.register_for_event('b2000000-0000-0000-0000-000000000005') is not null
    or public.register_for_event('b2000000-0000-0000-0000-000000000006') is not null
    or public.register_for_event('b2000000-0000-0000-0000-0000000000ff') is not null
    or public.register_for_event(null) is not null then
    raise exception 'Guest registered for an event that is not open';
  end if;

  first_id := public.register_for_event('b2000000-0000-0000-0000-000000000001');
  second_id := public.register_for_event('b2000000-0000-0000-0000-000000000001');
  if first_id is null or first_id is distinct from second_id then
    raise exception 'Registering twice must return one registration';
  end if;
  if not exists (select 1 from public.guest_events() where id = 'b2000000-0000-0000-0000-000000000001' and registered) then
    raise exception 'A registered open event is not marked registered';
  end if;
  if not exists (select 1 from public.my_attendee_tickets() where registration_id = first_id and attendee_name = 'Gina Guest') then
    raise exception 'Self-registration did not create a ticket';
  end if;
end $$;

reset role;
do $$
begin
  if (select count(*) from public.attendees where event_id = 'b2000000-0000-0000-0000-000000000001') <> 1
    or not exists (select 1 from public.attendees where event_id = 'b2000000-0000-0000-0000-000000000001'
      and contact = 'ge-guest@example.test' and source = 'Self-registration') then
    raise exception 'Self-registration row is wrong';
  end if;
end $$;
set local role authenticated;

select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000004', true);
do $$
begin
  if exists (select 1 from public.guest_events() where registered) then
    raise exception 'Unconfirmed email sees registered events';
  end if;
  if public.register_for_event('b2000000-0000-0000-0000-000000000001') is not null then
    raise exception 'Unconfirmed email registered';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000005', true);
do $$
begin
  if array(select id from public.guest_events()) <> array['b2000000-0000-0000-0000-000000000001']::uuid[] then
    raise exception 'A new guest should see only the open upcoming event';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000001', true);
do $$
begin
  if exists (select 1 from public.guest_events()) then raise exception 'An organizer can list guest events'; end if;
  if public.register_for_event('b2000000-0000-0000-0000-000000000001') is not null then
    raise exception 'An organizer registered as a guest';
  end if;
end $$;

reset role;
update public.profiles set is_disabled = true, disabled_at = now()
where id = 'a2000000-0000-0000-0000-000000000003';
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000003', true);
do $$
begin
  if exists (select 1 from public.guest_events()) then raise exception 'A disabled account can list events'; end if;
  if public.register_for_event('b2000000-0000-0000-0000-000000000001') is not null then
    raise exception 'A disabled account registered';
  end if;
end $$;

reset role;
update public.profiles set is_disabled = true, disabled_at = now()
where id = 'a2000000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000005', true);
do $$
begin
  if exists (select 1 from public.guest_events()) then
    raise exception 'Events of a disabled organizer are still open';
  end if;
end $$;

rollback;
