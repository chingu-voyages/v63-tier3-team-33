-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000011', '{"role":"manager","full_name":"Owner"}'),
  ('a0000000-0000-0000-0000-000000000012', '{"role":"guest","full_name":"Other"}');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000011', true);

do $$
declare
  first_path text := 'a0000000-0000-0000-0000-000000000011/12345678-1234-1234-1234-123456789012.png';
  first_url text := 'https://example.com/avatar.png';
begin
  insert into storage.objects (bucket_id, name) values ('profile-avatars', first_path);
  begin
    insert into storage.objects (bucket_id, name)
    values ('profile-avatars', 'a0000000-0000-0000-0000-000000000012/other.png');
    raise exception 'Another user''s avatar folder was writable';
  exception when insufficient_privilege then null;
  end;
  if not public.save_own_profile('Updated', first_url, first_path, null, null) then
    raise exception 'Could not save an owned avatar';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and full_name = 'Updated'
      and avatar_path = first_path and avatar_url = first_url and role = 'manager'
  ) then
    raise exception 'Profile update changed the wrong fields';
  end if;
end $$;

rollback;
