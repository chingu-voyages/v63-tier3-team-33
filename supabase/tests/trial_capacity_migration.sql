-- Run as a superuser against an empty, disposable trial_capacity_test database.
\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'trial_capacity_test' then
    raise exception 'Use an empty disposable trial_capacity_test database';
  end if;
end $$;

begin;
create role trial_fixture_auth_owner;
create role trial_fixture_migrator;
create schema auth authorization trial_fixture_auth_owner;
set local role trial_fixture_auth_owner;
create table auth.users (
  id uuid primary key,
  created_at timestamptz not null default now(),
  raw_app_meta_data jsonb
);
grant usage on schema auth to trial_fixture_migrator;
grant select, trigger on auth.users to trial_fixture_migrator;
reset role;
grant create on schema public to trial_fixture_migrator;

set local role trial_fixture_migrator;
\ir ../migrations/20261222000000_enforce_trial_capacity.sql
reset role;

set local role trial_fixture_auth_owner;
insert into auth.users (id, raw_app_meta_data)
select ('d1000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  '{"trial":true}'
from generate_series(1, 50) n;

insert into auth.users (id, raw_app_meta_data)
values ('d1000000-0000-4000-8000-000000000052', '{}');

do $$
begin
  begin
    insert into auth.users (id, raw_app_meta_data)
    values ('d1000000-0000-4000-8000-000000000051', '{"trial":true}');
    raise exception 'Capacity check did not reject insert';
  exception when raise_exception then
    if sqlerrm <> 'Trial capacity reached' then raise; end if;
  end;
end $$;
rollback;
