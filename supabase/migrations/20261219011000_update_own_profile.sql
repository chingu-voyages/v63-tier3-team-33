-- Limit self-service updates to these two fields; roles remain admin-controlled.
create function public.update_own_profile(display_name text, picture_url text)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;
  if display_name is null or char_length(trim(display_name)) not between 1 and 100 then
    raise exception 'Invalid display name';
  end if;
  if picture_url is not null and (picture_url !~ '^https://' or char_length(picture_url) > 2048) then
    raise exception 'Invalid avatar URL';
  end if;

  update public.profiles
  set full_name = trim(display_name), avatar_url = picture_url
  where id = (select auth.uid());
  if not found then
    raise exception 'Profile not found';
  end if;
end;
$$;

revoke execute on function public.update_own_profile(text, text) from public, anon;
grant execute on function public.update_own_profile(text, text) to authenticated;
