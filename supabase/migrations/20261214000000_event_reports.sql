create table public.event_reports (
  event_id uuid primary key references public.events (id) on delete cascade,
  metrics jsonb not null check (jsonb_typeof(metrics) = 'object'),
  report jsonb not null check (jsonb_typeof(report) = 'object'),
  generated_at timestamptz not null default now()
);

alter table public.event_reports enable row level security;
revoke all on public.event_reports from public, anon, authenticated;
grant select, insert, update on public.event_reports to authenticated;

create policy "Organizers can read their own event reports"
  on public.event_reports for select to authenticated
  using (exists (
    select 1 from public.events
    where events.id = event_reports.event_id and events.owner_id = (select auth.uid())
  ));

create policy "Organizers can create their own event reports"
  on public.event_reports for insert to authenticated
  with check (exists (
    select 1 from public.events
    where events.id = event_reports.event_id and events.owner_id = (select auth.uid())
  ));

create policy "Organizers can update their own event reports"
  on public.event_reports for update to authenticated
  using (exists (
    select 1 from public.events
    where events.id = event_reports.event_id and events.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.events
    where events.id = event_reports.event_id and events.owner_id = (select auth.uid())
  ));
