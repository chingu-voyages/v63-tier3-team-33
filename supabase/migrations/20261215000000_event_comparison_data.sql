create table public.event_comparison_data (
  event_id uuid primary key references public.events (id) on delete cascade,
  ended_at timestamptz not null,
  start_offset text not null check (start_offset ~ '^[+-](0[0-9]:[0-5][0-9]|1[0-3]:[0-5][0-9]|14:00)$'),
  registrations integer check (registrations is null or registrations >= 0),
  attendance integer check (attendance is null or attendance >= 0)
);

alter table public.event_comparison_data enable row level security;
revoke all on public.event_comparison_data from public, anon, authenticated;
grant select, insert, update on public.event_comparison_data to authenticated;

create policy "Organizers can read their own comparison data"
  on public.event_comparison_data for select to authenticated
  using (exists (
    select 1 from public.events
    where events.id = event_comparison_data.event_id and events.owner_id = (select auth.uid())
  ));

create policy "Organizers can create their own comparison data"
  on public.event_comparison_data for insert to authenticated
  with check (exists (
    select 1 from public.events
    where events.id = event_comparison_data.event_id and events.owner_id = (select auth.uid())
  ));

create policy "Organizers can update their own comparison data"
  on public.event_comparison_data for update to authenticated
  using (exists (
    select 1 from public.events
    where events.id = event_comparison_data.event_id and events.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.events
    where events.id = event_comparison_data.event_id and events.owner_id = (select auth.uid())
  ));
