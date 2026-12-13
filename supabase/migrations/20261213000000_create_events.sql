-- Manual events belong to the organizer who created them.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 150),
  event_date date not null,
  event_time time without time zone not null,
  location text not null check (char_length(btrim(location)) between 1 and 250),
  description text check (description is null or char_length(description) <= 5000),
  expected_attendance integer check (expected_attendance is null or expected_attendance >= 0),
  created_at timestamptz not null default now()
);

create index events_owner_date_idx on public.events (owner_id, event_date, event_time);

alter table public.events enable row level security;
revoke all on public.events from anon;

create policy "Organizers can read their own events"
  on public.events for select to authenticated
  using (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  );

create policy "Organizers can create their own events"
  on public.events for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  );

create policy "Organizers can update their own events"
  on public.events for update to authenticated
  using (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  )
  with check (
    (select auth.uid()) = owner_id
    and ((select public.has_role('manager')) or (select public.is_admin()))
  );
