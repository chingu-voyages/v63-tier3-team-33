-- Run against a migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, raw_user_meta_data)
values ('a0000000-0000-0000-0000-000000000021', '{"role":"manager","full_name":"Owner"}');
insert into auth.sessions (id, user_id, created_at)
values ('c0000000-0000-0000-0000-000000000021', 'a0000000-0000-0000-0000-000000000021', now() - interval '1 hour');
insert into public.events (id, owner_id, name, event_date, event_time, location)
values ('b0000000-0000-0000-0000-000000000021', 'a0000000-0000-0000-0000-000000000021', 'Event', '2026-01-01', '12:00', 'Test');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000021', true);
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000021","session_id":"c0000000-0000-0000-0000-000000000021"}', true);
do $$
begin
  if not public.is_account_active() or public.account_recently_authenticated() then
    raise exception 'Initial or recent-session status is incorrect';
  end if;
  if not public.disable_own_account() then raise exception 'Could not disable account'; end if;
  if public.is_account_active() or public.has_role('manager') or public.reactivate_own_account() then
    raise exception 'Disabled account or its old session remained active';
  end if;
  if exists (select 1 from public.profiles) or exists (select 1 from public.events) then
    raise exception 'Disabled account can read private data';
  end if;
  begin
    insert into storage.objects (bucket_id, name)
    values ('profile-avatars', 'a0000000-0000-0000-0000-000000000021/test.png');
    raise exception 'Disabled account can upload files';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.save_own_profile('Changed', null, null, null, null);
    raise exception 'Disabled account can update its profile';
  exception when raise_exception then
    if sqlerrm <> 'Active account required' then raise; end if;
  end;
end $$;

reset role;
insert into auth.sessions (id, user_id, created_at)
values ('c0000000-0000-0000-0000-000000000022', 'a0000000-0000-0000-0000-000000000021', clock_timestamp() + interval '1 second');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000021","session_id":"c0000000-0000-0000-0000-000000000022"}', true);
do $$
begin
  if not public.reactivate_own_account() then
    raise exception 'Fresh session could not reactivate the account';
  end if;
  if not public.account_recently_authenticated() or (select count(*) from public.events) <> 1 then
    raise exception 'Fresh session could not reactivate the account';
  end if;
end $$;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-000000000021","session_id":"c0000000-0000-0000-0000-000000000021"}', true);
do $$
begin
  if public.is_account_active() or exists (select 1 from public.events) then
    raise exception 'An old session regained access after reactivation';
  end if;
end $$;

rollback;
