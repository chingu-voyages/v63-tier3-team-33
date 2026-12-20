-- Auth's creation time and server-controlled trial flag are the source of truth
-- for both existing and new trials. Evaluate the deadline on every statement.
create function public.trial_access_status()
returns text
language sql
stable
security definer set search_path = ''
as $$
  select case
    when u.id is null then 'missing'
    when u.raw_app_meta_data -> 'trial' = 'true'::jsonb then
      case when u.created_at is not null
        and u.created_at + interval '24 hours' > statement_timestamp()
        then 'active' else 'expired' end
    else 'regular'
  end
  from (select auth.uid() as id) current_user_id
  left join auth.users u on u.id = current_user_id.id;
$$;

revoke all on function public.trial_access_status() from public, anon;
grant execute on function public.trial_access_status() to authenticated;

-- Restrictive policies compose with, rather than replace, existing ownership
-- policies. They also protect direct Supabase requests using an old session.
create policy "Active trial access" on public.profiles
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));
create policy "Active trial access" on public.organisations
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));
create policy "Active trial access" on public.events
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));
create policy "Active trial access" on public.event_reports
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));
create policy "Active trial access" on public.event_comparison_data
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));
create policy "Active trial access" on public.attendees
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));
create policy "Active trial access" on storage.objects
  as restrictive for all to authenticated
  using ((select public.trial_access_status()) in ('active', 'regular'))
  with check ((select public.trial_access_status()) in ('active', 'regular'));

-- This existing security-definer function bypasses table RLS, so guard it too.
create or replace function public.choose_account_type(chosen public.app_role)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null
    or (select public.trial_access_status()) not in ('active', 'regular')
    or chosen not in ('manager', 'guest') then
    return false;
  end if;

  update public.profiles
  set role = chosen, role_chosen = true
  where id = (select auth.uid()) and role_chosen = false;

  return found;
end;
$$;
