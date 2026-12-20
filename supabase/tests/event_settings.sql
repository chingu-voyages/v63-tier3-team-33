-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('a2000000-0000-0000-0000-000000000001', '{"role":"manager","full_name":"Owner"}'),
  ('a2000000-0000-0000-0000-000000000002', '{"role":"manager","full_name":"Other"}'),
  ('a2000000-0000-0000-0000-000000000003', '{"role":"guest","full_name":"Guest"}'),
  ('a2000000-0000-0000-0000-000000000004', '{"role":"manager","full_name":"Admin"}');
update public.profiles set role = 'admin' where id = 'a2000000-0000-0000-0000-000000000004';
insert into public.organisations (owner_id, name, type, about)
values
  ('a2000000-0000-0000-0000-000000000001', 'Owner', 'other', 'Keep this'),
  ('a2000000-0000-0000-0000-000000000002', 'Other', 'other', ''),
  ('a2000000-0000-0000-0000-000000000003', 'Guest', 'other', '');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000001', true);
update public.organisations
set event_settings = '{"currency":"GBP"}', event_settings_completed_at = '2026-01-01'
where owner_id = 'a2000000-0000-0000-0000-000000000001';
update public.organisations
set event_settings = '{"currency":"USD"}'
where owner_id = 'a2000000-0000-0000-0000-000000000001';

do $$
begin
  if (select event_settings->>'currency' from public.organisations) <> 'USD'
    or (select about from public.organisations) <> 'Keep this'
    or (select event_settings_completed_at from public.organisations) is null then
    raise exception 'Owner settings were not saved or other data changed';
  end if;
  begin
    update public.organisations set event_settings = '[]';
    raise exception 'Invalid settings update succeeded';
  exception when check_violation then null;
  end;
  if (select event_settings->>'currency' from public.organisations) <> 'USD' then
    raise exception 'Invalid update changed saved settings';
  end if;
  update public.organisations set event_settings = '{"currency":"stolen"}'
    where owner_id = 'a2000000-0000-0000-0000-000000000002';
  if found then raise exception 'Owner changed another organisation'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000002', true);
do $$
begin
  if exists (select 1 from public.organisations where event_settings is not null) then
    raise exception 'Other manager read owner settings';
  end if;
  update public.organisations set event_settings = '{"currency":"stolen"}'
    where owner_id = 'a2000000-0000-0000-0000-000000000001';
  if found then raise exception 'Other manager changed owner settings'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000003', true);
do $$
begin
  update public.organisations set event_settings = '{"currency":"stolen"}';
  if found then raise exception 'Guest changed settings'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'a2000000-0000-0000-0000-000000000004', true);
do $$
begin
  if not exists (select 1 from public.organisations where event_settings->>'currency' = 'USD') then
    raise exception 'Existing admin read access was lost';
  end if;
  update public.organisations set event_settings = '{"currency":"stolen"}'
    where owner_id = 'a2000000-0000-0000-0000-000000000001';
  if found then raise exception 'Admin changed another organisation'; end if;
end $$;

rollback;
