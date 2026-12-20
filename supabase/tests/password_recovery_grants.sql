-- Run against an empty, migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, raw_user_meta_data, raw_app_meta_data) values
  ('a4000000-0000-4000-8000-000000000001', '{"role":"manager","full_name":"First"}', '{}'),
  ('a4000000-0000-4000-8000-000000000002', '{"role":"manager","full_name":"Second"}', '{}');
insert into auth.sessions (id, user_id) values
  ('b4000000-0000-4000-8000-000000000001', 'a4000000-0000-4000-8000-000000000001'),
  ('b4000000-0000-4000-8000-000000000002', 'a4000000-0000-4000-8000-000000000001'),
  ('b4000000-0000-4000-8000-000000000003', 'a4000000-0000-4000-8000-000000000002');

do $$
begin
  if has_function_privilege('anon', 'public.issue_password_recovery_grant(uuid,uuid)', 'execute')
    or has_function_privilege('authenticated', 'public.issue_password_recovery_grant(uuid,uuid)', 'execute')
    or has_function_privilege('anon', 'public.has_password_recovery_grant(uuid,uuid)', 'execute')
    or has_function_privilege('authenticated', 'public.has_password_recovery_grant(uuid,uuid)', 'execute')
    or has_function_privilege('anon', 'public.consume_password_recovery_grant(uuid,uuid)', 'execute')
    or has_function_privilege('authenticated', 'public.consume_password_recovery_grant(uuid,uuid)', 'execute')
    or not has_function_privilege('service_role', 'public.issue_password_recovery_grant(uuid,uuid)', 'execute')
    or has_table_privilege('service_role', 'password_recovery_private.grants', 'select') then
    raise exception 'Unexpected recovery grant privileges';
  end if;
end $$;

set local role service_role;
do $$
begin
  if public.issue_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000003') then
    raise exception 'Grant accepted another user''s session';
  end if;
  if not public.issue_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001') then
    raise exception 'Could not issue recovery grant';
  end if;
  if not public.has_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001')
    or public.has_password_recovery_grant('a4000000-0000-4000-8000-000000000002', 'b4000000-0000-4000-8000-000000000001')
    or public.has_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000002') then
    raise exception 'Recovery grant was not bound to user and session';
  end if;
  if not public.consume_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001')
    or public.consume_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001') then
    raise exception 'Recovery grant was not single use';
  end if;
  perform public.issue_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001');
  perform public.issue_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000002');
  if public.has_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000001') then
    raise exception 'New recovery did not invalidate the earlier session';
  end if;
end $$;

reset role;
update password_recovery_private.grants set expires_at = clock_timestamp()
where user_id = 'a4000000-0000-4000-8000-000000000001';
set local role service_role;
do $$
begin
  if public.has_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000002')
    or public.consume_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000002') then
    raise exception 'Expired recovery grant was accepted';
  end if;
  perform public.issue_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000002');
end $$;

reset role;
delete from auth.sessions where id = 'b4000000-0000-4000-8000-000000000002';
set local role service_role;
do $$
begin
  if public.has_password_recovery_grant('a4000000-0000-4000-8000-000000000001', 'b4000000-0000-4000-8000-000000000002') then
    raise exception 'Revoked session retained its grant';
  end if;
end $$;
rollback;
