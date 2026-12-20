-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data) values
  ('a3000000-0000-0000-0000-000000000001', now() - interval '24 hours',
   '{"role":"manager","full_name":"Expired"}', '{"trial":true}'),
  ('a3000000-0000-0000-0000-000000000002', now() - interval '24 hours' + interval '1 minute',
   '{"role":"manager","full_name":"Active"}', '{"trial":true}'),
  ('a3000000-0000-0000-0000-000000000003', now() - interval '48 hours',
   '{"role":"manager","full_name":"Ordinary","trial":true}', '{}');

insert into public.events (id, owner_id, name, event_date, event_time, location) values
  ('b3000000-0000-0000-0000-000000000001', 'a3000000-0000-0000-0000-000000000001', 'Expired event', '2026-01-01', '12:00', 'Test'),
  ('b3000000-0000-0000-0000-000000000002', 'a3000000-0000-0000-0000-000000000002', 'Active event', '2026-01-01', '12:00', 'Test'),
  ('b3000000-0000-0000-0000-000000000003', 'a3000000-0000-0000-0000-000000000003', 'Ordinary event', '2026-01-01', '12:00', 'Test');

insert into public.organisations (owner_id, name, type, about)
values ('a3000000-0000-0000-0000-000000000001', 'Expired organisation', 'other', '');
insert into public.event_reports (event_id, metrics, report)
values ('b3000000-0000-0000-0000-000000000001', '{}', '{}');
insert into public.event_comparison_data (event_id, ended_at, start_offset)
values ('b3000000-0000-0000-0000-000000000001', now(), '+00:00');
insert into public.attendees (event_id, name, contact)
values ('b3000000-0000-0000-0000-000000000001', 'Attendee', 'test@example.invalid');
insert into storage.objects (bucket_id, name)
values ('organisation-logos', 'a3000000-0000-0000-0000-000000000001/logo.png');
update public.profiles set role_chosen = false
where id = 'a3000000-0000-0000-0000-000000000001';

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a3000000-0000-0000-0000-000000000001', true);
do $$
begin
  if public.trial_access_status() <> 'expired' then raise exception 'Expired trial was not identified'; end if;
  if exists (select 1 from public.profiles) or exists (select 1 from public.organisations) then
    raise exception 'Expired trial session can read profile or organisation';
  end if;
  if exists (select 1 from public.event_reports)
    or exists (select 1 from public.event_comparison_data)
    or exists (select 1 from public.attendees) then
    raise exception 'Expired trial can read event data';
  end if;
  if exists (select 1 from storage.objects) then raise exception 'Expired trial can list logos'; end if;
  if public.choose_account_type('manager') then raise exception 'Expired trial can change account type'; end if;
  if exists (select 1 from public.events) then
    raise exception 'Expired trial session can read workspace data';
  end if;
  update public.events set name = 'Changed';
  if found then raise exception 'Expired trial session can update workspace data'; end if;
  begin
    insert into public.events (owner_id, name, event_date, event_time, location)
    values ('a3000000-0000-0000-0000-000000000001', 'New', '2026-01-01', '12:00', 'Test');
    raise exception 'Expired trial session can insert workspace data';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id, name)
    values ('organisation-logos', 'a3000000-0000-0000-0000-000000000001/new.png');
    raise exception 'Expired trial can upload a logo';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'a3000000-0000-0000-0000-000000000002', true);
do $$
begin
  if public.trial_access_status() <> 'active' then raise exception 'Active trial was not identified'; end if;
  if not exists (select 1 from public.events where name = 'Active event') then
    raise exception 'Active trial cannot read its event';
  end if;
  update public.events set name = 'Active updated';
  if not found then raise exception 'Active trial cannot update its event'; end if;
  insert into public.organisations (owner_id, name, type, about)
  values ('a3000000-0000-0000-0000-000000000002', 'New trial', 'other', '');
  insert into public.events (id, owner_id, name, event_date, event_time, location)
  values ('b3000000-0000-0000-0000-000000000004', 'a3000000-0000-0000-0000-000000000002',
    'New trial event', '2026-01-01', '12:00', 'Test');
  insert into public.event_reports (event_id, metrics, report)
  values ('b3000000-0000-0000-0000-000000000004', '{}', '{}');
  insert into public.event_comparison_data (event_id, ended_at, start_offset)
  values ('b3000000-0000-0000-0000-000000000004', now(), '+00:00');
  insert into public.attendees (event_id, name, contact)
  values ('b3000000-0000-0000-0000-000000000004', 'Attendee', 'test@example.invalid');
  if not exists (select 1 from public.event_reports)
    or not exists (select 1 from public.event_comparison_data)
    or not exists (select 1 from public.attendees) then
    raise exception 'Active trial cannot create sample data';
  end if;
  insert into storage.objects (bucket_id, name)
  values ('organisation-logos', 'a3000000-0000-0000-0000-000000000002/logo.png');
  if not exists (select 1 from storage.objects where name like '%000002/logo.png') then
    raise exception 'Active trial cannot access its logo';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a3000000-0000-0000-0000-000000000003', true);
do $$
begin
  if public.trial_access_status() <> 'regular' then raise exception 'Ordinary account was treated as a trial'; end if;
  if not exists (select 1 from public.events where name = 'Ordinary event') then
    raise exception 'Ordinary user cannot read its event';
  end if;
  update public.events set name = 'Ordinary updated';
  if not found then raise exception 'Ordinary user cannot update its event'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a3000000-0000-0000-0000-000000000004', true);
do $$
begin
  if public.trial_access_status() <> 'missing' then raise exception 'Missing account was allowed'; end if;
  if exists (select 1 from public.events) then raise exception 'Missing account can read events'; end if;
end $$;

rollback;
