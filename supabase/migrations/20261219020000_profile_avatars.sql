alter table public.profiles
  add column avatar_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-avatars', 'profile-avatars', true, 2097152, array['image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Users can upload their own avatars"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can list their own avatars"
  on storage.objects for select to authenticated
  using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users can delete their own avatars"
  on storage.objects for delete to authenticated
  using (bucket_id = 'profile-avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop function public.update_own_profile(text, text);

create function public.save_own_profile(
  display_name text, picture_url text, picture_path text,
  expected_url text, expected_path text
)
returns boolean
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
  if picture_path is not null and picture_path !~ (
    '^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.(png|jpg)$'
  ) then
    raise exception 'Invalid avatar path';
  end if;
  if picture_path is not null and picture_url is null then
    raise exception 'Avatar URL required';
  end if;

  update public.profiles
  set full_name = trim(display_name), avatar_url = picture_url, avatar_path = picture_path
  where id = (select auth.uid())
    and avatar_url is not distinct from expected_url
    and avatar_path is not distinct from expected_path;
  return found;
end;
$$;

revoke execute on function public.save_own_profile(text, text, text, text, text) from public, anon;
grant execute on function public.save_own_profile(text, text, text, text, text) to authenticated;
