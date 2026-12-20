-- Run against a disposable database migrated up to (but not including) the
-- event-settings migration: psql -v ON_ERROR_STOP=1 -f this file.
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('a1000000-0000-0000-0000-000000000001', '{"role":"manager","full_name":"Branded"}'),
  ('a1000000-0000-0000-0000-000000000002', '{"role":"manager","full_name":"Incomplete"}');

insert into public.organisations (owner_id, name, type, about, brand_name, primary_color, secondary_color, font, branding_saved_at)
values ('a1000000-0000-0000-0000-000000000001', 'Legacy', 'other', 'Preserve me', 'Brand', '#123456', '#654321', 'inter', '2026-01-01');
insert into public.organisations (owner_id, name, type, about)
values ('a1000000-0000-0000-0000-000000000002', 'Incomplete', 'other', '');

\ir ../migrations/20261220000000_organisation_event_settings.sql

do $$
begin
  if not exists (
    select 1 from public.organisations
    where owner_id = 'a1000000-0000-0000-0000-000000000001'
      and name = 'Legacy' and about = 'Preserve me'
      and event_settings is null and event_settings_completed_at = branding_saved_at
  ) then raise exception 'Branded legacy organisation was not preserved'; end if;
  if not exists (
    select 1 from public.organisations
    where owner_id = 'a1000000-0000-0000-0000-000000000002'
      and event_settings is null and event_settings_completed_at is null
  ) then raise exception 'Incomplete organisation was marked complete'; end if;
end $$;

rollback;
