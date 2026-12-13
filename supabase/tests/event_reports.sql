-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000001', '{"role":"manager","full_name":"Owner"}'),
  ('a0000000-0000-0000-0000-000000000002', '{"role":"manager","full_name":"Other"}'),
  ('a0000000-0000-0000-0000-000000000003', '{"role":"guest","full_name":"Guest"}'),
  ('a0000000-0000-0000-0000-000000000004', '{"role":"manager","full_name":"Admin"}');
update public.profiles set role = 'admin' where id = 'a0000000-0000-0000-0000-000000000004';

insert into public.events (id, owner_id, name, event_date, event_time, location) values
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Owner event', '2026-01-01', '12:00', 'Test'),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000002', 'Other event', '2026-01-01', '12:00', 'Test'),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000003', 'Guest event', '2026-01-01', '12:00', 'Test');

do $$
begin
  if has_table_privilege('anon', 'public.event_reports', 'select')
    or has_table_privilege('authenticated', 'public.event_reports', 'delete') then
    raise exception 'Unexpected report privileges';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000001', true);
insert into public.event_reports (event_id, metrics, report)
values ('b0000000-0000-0000-0000-000000000001', '{"attendance":0}', '{"summary":"first"}');
insert into public.event_reports (event_id, metrics, report)
values ('b0000000-0000-0000-0000-000000000001', '{"attendance":10}', '{"summary":"updated"}')
on conflict (event_id) do update set metrics = excluded.metrics, report = excluded.report;

do $$
begin
  if (select count(*) from public.event_reports) <> 1
    or (select metrics->>'attendance' from public.event_reports) <> '10'
    or (select report->>'summary' from public.event_reports) <> 'updated' then
    raise exception 'Owner could not save and replace report';
  end if;
  begin
    update public.event_reports set metrics = '[]', report = '{"summary":"invalid"}';
    raise exception 'Invalid report update succeeded';
  exception when check_violation then null;
  end;
  if (select report->>'summary' from public.event_reports) <> 'updated' then
    raise exception 'Failed update changed saved report';
  end if;
  begin
    insert into public.event_reports (event_id, metrics, report)
    values ('b0000000-0000-0000-0000-000000000002', '{}', '{}');
    raise exception 'Owner inserted another organizer report';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.event_reports) then
    raise exception 'Other organizer can read report';
  end if;
  update public.event_reports set report = '{"summary":"stolen"}';
  if found then raise exception 'Other organizer can update report'; end if;
  begin
    insert into public.event_reports (event_id, metrics, report)
    values ('b0000000-0000-0000-0000-000000000001', '{}', '{}')
    on conflict (event_id) do update set report = excluded.report;
    raise exception 'Other organizer can replace report';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000004', true);
do $$
begin
  if exists (select 1 from public.event_reports) then
    raise exception 'Admin can read another organizer report';
  end if;
end $$;

select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true);
do $$
begin
  if exists (select 1 from public.event_reports) then
    raise exception 'Guest can read report';
  end if;
  begin
    insert into public.event_reports (event_id, metrics, report)
    values ('b0000000-0000-0000-0000-000000000003', '{}', '{}');
    raise exception 'Guest created report';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
delete from public.events where id = 'b0000000-0000-0000-0000-000000000001';
do $$
begin
  if exists (select 1 from public.event_reports) then
    raise exception 'Deleting an event did not delete its report';
  end if;
end $$;

rollback;
