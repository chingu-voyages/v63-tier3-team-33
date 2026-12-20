alter table public.profiles
  add column is_disabled boolean not null default false,
  add column disabled_at timestamptz;

-- A reactivated account only accepts sessions created after its last disable.
create function public.is_account_active()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and not p.is_disabled
      and (
        p.disabled_at is null or exists (
          select 1 from auth.sessions s
          where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
            and s.user_id = p.id and s.created_at > p.disabled_at
        )
      )
  );
$$;

create function public.reactivate_own_account()
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles p set is_disabled = false
  where p.id = (select auth.uid()) and p.is_disabled
    and exists (
      select 1 from auth.sessions s
      where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
        and s.user_id = p.id and s.created_at > p.disabled_at
    );
  if found then return true; end if;
  return public.is_account_active();
end;
$$;
