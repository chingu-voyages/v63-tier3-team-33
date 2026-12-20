-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('a1000000-0000-0000-0000-000000000001', '{"role":"manager","full_name":"Owner"}'),
  ('a1000000-0000-0000-0000-000000000002', '{"role":"manager","full_name":"Other"}'),
  ('a1000000-0000-0000-0000-000000000003', '{"role":"guest","full_name":"Guest"}'),
  ('a1000000-0000-0000-0000-000000000004', '{"role":"manager","full_name":"Admin"}');
update public.profiles set role = 'admin' where id = 'a1000000-0000-0000-0000-000000000004';
insert into public.events (id, owner_id, name, event_date, event_time, location) values
  ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'Owner event', '2026-01-01', '12:00', 'Test'),
  ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', 'Other event', '2026-01-01', '12:00', 'Test'),
  ('b1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000003', 'Guest event', '2026-01-01', '12:00', 'Test');

do $$
begin
  if has_table_privilege('anon', 'public.event_comparison_data', 'select')
    or has_table_privilege('authenticated', 'public.event_comparison_data', 'delete') then
    raise exception 'Unexpected comparison privileges';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000001', true);
insert into public.event_comparison_data (event_id, ended_at, start_offset, registrations, attendance)
values ('b1000000-0000-0000-0000-000000000001', '2026-01-01 14:00+00', '+00:00', 0, null);
insert into public.event_comparison_data (event_id, ended_at, start_offset, registrations, attendance)
values ('b1000000-0000-0000-0000-000000000001', '2026-01-01 15:00+00', '+00:00', 20, 10)
on conflict (event_id) do update set registrations = excluded.registrations, attendance = excluded.attendance;

do $$
begin
  if (select count(*) from public.event_comparison_data) <> 1
    or (select registrations from public.event_comparison_data) <> 20
    or (select attendance from public.event_comparison_data) <> 10 then
    raise exception 'Owner could not save and replace comparison data';
  end if;
  begin
    update public.event_comparison_data set attendance = -1;
    raise exception 'Negative attendance accepted';
  exception when check_violation then null;
  end;
  begin
    update public.event_comparison_data set start_offset = '+14:30';
    raise exception 'Invalid UTC offset accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.event_comparison_data (event_id, ended_at, start_offset)
    values ('b1000000-0000-0000-0000-000000000002', now(), '+00:00');
    raise exception 'Owner inserted another organizer comparison';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.event_comparison_data) then raise exception 'Other organizer can read comparison'; end if;
  update public.event_comparison_data set attendance = 99;
  if found then raise exception 'Other organizer can update comparison'; end if;
  begin
    insert into public.event_comparison_data (event_id, ended_at, start_offset)
    values ('b1000000-0000-0000-0000-000000000001', now(), '+00:00')
    on conflict (event_id) do update set attendance = 99;
    raise exception 'Other organizer can replace comparison';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000004', true);
do $$
begin
  if exists (select 1 from public.event_comparison_data) then raise exception 'Admin can read another organizer comparison'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000003', true);
do $$
begin
  if exists (select 1 from public.event_comparison_data) then raise exception 'Guest can read comparison'; end if;
  begin
    insert into public.event_comparison_data (event_id, ended_at, start_offset)
    values ('b1000000-0000-0000-0000-000000000003', now(), '+00:00');
    raise exception 'Guest created comparison';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
delete from public.events where id = 'b1000000-0000-0000-0000-000000000001';
do $$
begin
  if exists (select 1 from public.event_comparison_data) then raise exception 'Deleting an event did not delete its comparison data'; end if;
end $$;
rollback;
