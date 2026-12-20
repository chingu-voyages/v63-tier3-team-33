create schema password_recovery_private;
revoke all on schema password_recovery_private from public, anon, authenticated, service_role;

create table password_recovery_private.grants (
  user_id uuid primary key references auth.users(id) on delete cascade,
  session_id uuid not null,
  expires_at timestamptz not null
);
revoke all on password_recovery_private.grants from public, anon, authenticated, service_role;
create index password_recovery_grants_expiry_idx on password_recovery_private.grants (expires_at);

create function public.issue_password_recovery_grant(p_user_id uuid, p_session_id uuid)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from auth.sessions where id = p_session_id and user_id = p_user_id
  ) then
    return false;
  end if;

  delete from password_recovery_private.grants where expires_at <= clock_timestamp();
  insert into password_recovery_private.grants (user_id, session_id, expires_at)
  values (p_user_id, p_session_id, clock_timestamp() + interval '15 minutes')
  on conflict (user_id) do update
    set session_id = excluded.session_id, expires_at = excluded.expires_at;
  return true;
end;
$$;

create function public.has_password_recovery_grant(p_user_id uuid, p_session_id uuid)
returns boolean
language sql
security definer set search_path = ''
as $$
  select exists (
    select 1
    from password_recovery_private.grants g
    join auth.sessions s on s.id = g.session_id and s.user_id = g.user_id
    where g.user_id = p_user_id and g.session_id = p_session_id
      and g.expires_at > clock_timestamp()
  );
$$;

create function public.consume_password_recovery_grant(p_user_id uuid, p_session_id uuid)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  consumed boolean;
begin
  delete from password_recovery_private.grants g
  using auth.sessions s
  where g.user_id = p_user_id and g.session_id = p_session_id
    and s.id = g.session_id and s.user_id = g.user_id
    and g.expires_at > clock_timestamp()
  returning true into consumed;
  return coalesce(consumed, false);
end;
$$;

revoke all on function public.issue_password_recovery_grant(uuid, uuid) from public, anon, authenticated;
revoke all on function public.has_password_recovery_grant(uuid, uuid) from public, anon, authenticated;
revoke all on function public.consume_password_recovery_grant(uuid, uuid) from public, anon, authenticated;
grant execute on function public.issue_password_recovery_grant(uuid, uuid) to service_role;
grant execute on function public.has_password_recovery_grant(uuid, uuid) to service_role;
grant execute on function public.consume_password_recovery_grant(uuid, uuid) to service_role;
