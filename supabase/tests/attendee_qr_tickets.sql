-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('a1000000-0000-0000-0000-000000000001', 'qr-owner@example.test', now(), '{"role":"manager","full_name":"Owner"}'),
  ('a1000000-0000-0000-0000-000000000002', 'qr-other@example.test', now(), '{"role":"manager","full_name":"Other"}'),
  ('a1000000-0000-0000-0000-000000000003', 'qr-guest@example.test', now(), '{"role":"guest","full_name":"Guest"}'),
  ('a1000000-0000-0000-0000-000000000004', 'qr-pending@example.test', null, '{"role":"guest","full_name":"Pending"}');
insert into public.events (id, owner_id, name, event_date, event_time, location) values
  ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'Owner event', '2026-01-01', '12:00', 'Test'),
  ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', 'Other event', '2026-01-01', '12:00', 'Test');
insert into public.organisations (owner_id, name, type, about, primary_color, secondary_color, logo_path)
values ('a1000000-0000-0000-0000-000000000001', 'QR org', 'other', '', '#112233', '#445566',
  'a1000000-0000-0000-0000-000000000001/org.png');
update public.events set qr_primary_color = '#AABBCC', qr_secondary_color = '#112244',
  qr_logo_path = 'a1000000-0000-0000-0000-000000000001/events/b1000000-0000-0000-0000-000000000001/logo.png'
where id = 'b1000000-0000-0000-0000-000000000001';
insert into public.attendees (registration_id, event_id, name, contact) values
  ('QR-TEST-1', 'b1000000-0000-0000-0000-000000000001', 'Guest', ' QR-GUEST@example.test '),
  ('QR-TEST-2', 'b1000000-0000-0000-0000-000000000002', 'Other', 'other@example.test'),
  ('QR-TEST-3', 'b1000000-0000-0000-0000-000000000001', 'Pending', 'qr-pending@example.test'),
  ('QR-TEST-4', 'b1000000-0000-0000-0000-000000000001', 'Not exact', 'qr-guest@example.test extra');

do $$
begin
  if has_function_privilege('anon', 'public.my_attendee_tickets()', 'execute') then
    raise exception 'Anonymous users can list tickets';
  end if;
  if has_column_privilege('authenticated', 'public.attendees', 'qr_token', 'update') then
    raise exception 'Authenticated users can choose ticket tokens';
  end if;
  if (select count(distinct qr_token) from public.attendees where registration_id like 'QR-TEST-%') <> 4 then
    raise exception 'Ticket tokens must be unique';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000003', true);
do $$
begin
  if (select count(*) from public.my_attendee_tickets()) <> 1
    or (select registration_id from public.my_attendee_tickets()) <> 'QR-TEST-1' then
    raise exception 'Guest could not access only their confirmed email ticket';
  end if;
  if (select primary_color from public.my_attendee_tickets()) <> '#AABBCC'
    or (select secondary_color from public.my_attendee_tickets()) <> '#112244'
    or (select logo_path from public.my_attendee_tickets()) not like '%/events/%' then
    raise exception 'Event branding did not override organization branding';
  end if;
  if exists (select 1 from public.attendees) then raise exception 'Guest can read attendee table'; end if;
  update public.attendees set checked_in_at = now() where registration_id = 'QR-TEST-1';
  if found then raise exception 'Guest can check themselves in'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000001', true);
update public.events set qr_primary_color = null, qr_secondary_color = null, qr_logo_path = null
where id = 'b1000000-0000-0000-0000-000000000001';
select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000003', true);
do $$
begin
  if (select primary_color from public.my_attendee_tickets()) <> '#112233'
    or (select secondary_color from public.my_attendee_tickets()) <> '#445566'
    or (select logo_path from public.my_attendee_tickets()) not like '%/org.png' then
    raise exception 'Guest ticket did not inherit organization branding';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000004', true);
do $$
begin
  if exists (select 1 from public.my_attendee_tickets()) then
    raise exception 'Unconfirmed email can access tickets';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000002', true);
do $$
begin
  update public.attendees set checked_in_at = now() where registration_id = 'QR-TEST-1';
  if found then raise exception 'Other organizer can check in owner attendee'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000001', true);
do $$
declare
  previous_token uuid;
  first_check_in timestamptz;
begin
  select qr_token into previous_token from public.attendees where registration_id = 'QR-TEST-1';
  update public.attendees set checked_in_at = now()
  where qr_token = previous_token and event_id = 'b1000000-0000-0000-0000-000000000002';
  if found then raise exception 'Wrong-event scan checked in attendee'; end if;
  update public.attendees set checked_in_at = now()
  where qr_token = previous_token and event_id = 'b1000000-0000-0000-0000-000000000001'
    and checked_in_at is null;
  if not found then raise exception 'Owner could not check in attendee'; end if;
  select checked_in_at into first_check_in from public.attendees where registration_id = 'QR-TEST-1';
  update public.attendees set checked_in_at = now() + interval '1 hour'
  where qr_token = previous_token and event_id = 'b1000000-0000-0000-0000-000000000001'
    and checked_in_at is null;
  if found or (select checked_in_at from public.attendees where registration_id = 'QR-TEST-1') <> first_check_in then
    raise exception 'Duplicate scan changed the check-in';
  end if;
  update public.attendees set contact = 'qr-guest@example.test' where registration_id = 'QR-TEST-1';
  if (select qr_token from public.attendees where registration_id = 'QR-TEST-1') <> previous_token then
    raise exception 'Case-only contact change invalidated the ticket';
  end if;
  update public.attendees set contact = 'qr-new@example.test' where registration_id = 'QR-TEST-1';
  if (select qr_token from public.attendees where registration_id = 'QR-TEST-1') = previous_token then
    raise exception 'Changing contact did not invalidate the old ticket';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000003', true);
do $$
begin
  if exists (select 1 from public.my_attendee_tickets()) then
    raise exception 'Previous guest can still see the reassigned ticket';
  end if;
end $$;

rollback;
