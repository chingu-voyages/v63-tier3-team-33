-- Organisation Setup and Brand Customization (SCRUM-13, SCRUM-14).
--
-- One organisation per Organizer (a `manager`, or an admin). Step 1 fills in the
-- name, type, website and about text. Step 2 fills in the brand columns and the
-- logo. Saving Step 2 sets branding_saved_at, which is how the app knows the step
-- is done (see lib/onboarding/progress.ts).
--
-- Logos live in the public "organisation-logos" bucket. Anyone can read them,
-- because they're shown on public event pages. Only the owner can upload to or
-- delete from their own folder, which is named after their user id.
--
-- The limits below mirror lib/onboarding/rules.ts and lib/onboarding/branding-rules.ts.

create table public.organisations (
  id         uuid primary key default gen_random_uuid(),
  -- One organisation per Organizer. The app upserts on this column, so saving Step 1
  -- twice updates the same row.
  owner_id   uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),

  -- Step 1: Organisation Setup.
  name       text not null check (char_length(name) between 1 and 100),
  type       text not null check (
    type in ('event_management', 'corporate', 'educational', 'non_profit', 'government', 'community', 'other')
  ),
  -- Case-insensitive: the app's URL check accepts "HTTPS://" as well.
  website    text check (website is null or (website ~* '^https?://' and char_length(website) <= 2048)),
  about      text not null default '' check (char_length(about) <= 500),

  -- Step 2: Brand Customization. Empty until the step is saved.
  brand_name        text check (brand_name is null or char_length(brand_name) between 1 and 50),
  primary_color     text check (primary_color ~ '^#[0-9A-F]{6}$'),
  secondary_color   text check (secondary_color ~ '^#[0-9A-F]{6}$'),
  font              text check (font in ('inter', 'roboto', 'poppins', 'open_sans', 'lato')),
  -- Storage path inside the logo bucket: "<owner id>/<random name>.<ext>".
  logo_path         text check (logo_path is null or (logo_path like (owner_id::text || '/%') and char_length(logo_path) <= 200)),
  branding_saved_at timestamptz,

  -- Step 2 only counts as saved once every branding field is set.
  constraint branding_complete check (
    branding_saved_at is null
    or (brand_name is not null and primary_color is not null and secondary_color is not null and font is not null)
  )
);

alter table public.organisations enable row level security;

-- The API roles can't reach this table without a signed-in session.
revoke all on public.organisations from anon;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------

-- Organizers and admins may create or change an organisation. The app checks the
-- same rule with requireUser(), but RLS is what stops a direct API call.
create policy "Organizers can read their own organisation"
  on public.organisations for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Admins can read all organisations"
  on public.organisations for select
  to authenticated
  using ((select public.is_admin()));

create policy "Organizers can create their own organisation"
  on public.organisations for insert
  to authenticated
  with check (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  );

create policy "Organizers can update their own organisation"
  on public.organisations for update
  to authenticated
  using (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  )
  with check (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  );

-- No delete policy: nobody can delete an organisation from the app. Deleting the
-- owner's profile removes it (on delete cascade).

-- ---------------------------------------------------------------------------
-- Logo storage
-- ---------------------------------------------------------------------------

-- 2MB and the three allowed types are enforced here as well as in the app, so
-- an oversized or wrong-type file is refused even if the app is bypassed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'organisation-logos',
  'organisation-logos',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/svg+xml']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Reading a public bucket doesn't go through these policies. The select policy
-- only lets owners list their own files.
create policy "Organizers can upload logos to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'organisation-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and ((select public.has_role('manager')) or (select public.is_admin()))
  );

create policy "Organizers can list their own logos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'organisation-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Organizers can delete their own logos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'organisation-logos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
