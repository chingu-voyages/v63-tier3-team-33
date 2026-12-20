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

create function public.disable_own_account()
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_account_active() then return false; end if;
  update public.profiles
  set is_disabled = true, disabled_at = clock_timestamp()
  where id = (select auth.uid());
  return found;
end;
$$;

create function public.account_recently_authenticated()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_account_active() and exists (
    select 1 from auth.sessions s
    where s.id = nullif((select auth.jwt()) ->> 'session_id', '')::uuid
      and s.user_id = (select auth.uid())
      and s.created_at > statement_timestamp() - interval '10 minutes'
  );
$$;

revoke execute on function public.is_account_active() from public, anon;
revoke execute on function public.reactivate_own_account() from public, anon;
revoke execute on function public.disable_own_account() from public, anon;
revoke execute on function public.account_recently_authenticated() from public, anon;
grant execute on function public.is_account_active() to authenticated;
grant execute on function public.reactivate_own_account() to authenticated;
grant execute on function public.disable_own_account() to authenticated;
grant execute on function public.account_recently_authenticated() to authenticated;

create policy "Only active accounts can use profiles"
  on public.profiles as restrictive for all to authenticated
  using ((select public.is_account_active())) with check ((select public.is_account_active()));
create policy "Only active accounts can use organisations"
  on public.organisations as restrictive for all to authenticated
  using ((select public.is_account_active())) with check ((select public.is_account_active()));
create policy "Only active accounts can use events"
  on public.events as restrictive for all to authenticated
  using ((select public.is_account_active())) with check ((select public.is_account_active()));
create policy "Only active accounts can use event reports"
  on public.event_reports as restrictive for all to authenticated
  using ((select public.is_account_active())) with check ((select public.is_account_active()));
create policy "Only active accounts can use comparison data"
  on public.event_comparison_data as restrictive for all to authenticated
  using ((select public.is_account_active())) with check ((select public.is_account_active()));
create policy "Only active accounts can use their stored files"
  on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('profile-avatars', 'organisation-logos') or (select public.is_account_active()))
  with check (bucket_id not in ('profile-avatars', 'organisation-logos') or (select public.is_account_active()));

create or replace function public.has_role(required public.app_role)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_account_active() and exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = required
  );
$$;

create or replace function public.choose_account_type(chosen public.app_role)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_account_active() or chosen not in ('manager', 'guest') then return false; end if;
  update public.profiles set role = chosen, role_chosen = true
  where id = (select auth.uid()) and role_chosen = false;
  return found;
end;
$$;

create or replace function public.save_own_profile(
  display_name text, picture_url text, picture_path text,
  expected_url text, expected_path text
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_account_active() then raise exception 'Active account required'; end if;
  if display_name is null or char_length(trim(display_name)) not between 1 and 100 then
    raise exception 'Invalid display name';
  end if;
  if picture_url is not null and (picture_url !~ '^https://' or char_length(picture_url) > 2048) then
    raise exception 'Invalid avatar URL';
  end if;
  if picture_path is not null and picture_path !~ (
    '^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.(png|jpg)$'
  ) then raise exception 'Invalid avatar path'; end if;
  if picture_path is not null and picture_url is null then raise exception 'Avatar URL required'; end if;
  update public.profiles
  set full_name = trim(display_name), avatar_url = picture_url, avatar_path = picture_path
  where id = (select auth.uid())
    and avatar_url is not distinct from expected_url
    and avatar_path is not distinct from expected_path;
  return found;
end;
$$;
