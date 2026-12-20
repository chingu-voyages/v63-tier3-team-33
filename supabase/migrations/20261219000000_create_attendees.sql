create table public.attendees (
  registration_id text primary key
    default 'REG-' || upper(left(replace(gen_random_uuid()::text, '-', ''), 8)),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 150),
  contact text not null check (char_length(btrim(contact)) between 1 and 250),
  source text not null default '' check (char_length(source) <= 100),
  created_at timestamptz not null default now()
);

create index attendees_event_idx on public.attendees (event_id, created_at);

alter table public.attendees enable row level security;
revoke all on public.attendees from public, anon, authenticated;
-- Registration IDs are generated here and never change.
grant select, insert (event_id, name, contact, source), update (name, contact, source)
  on public.attendees to authenticated;

create policy "Organizers can manage their own event attendees"
  on public.attendees for all to authenticated
  using (exists (
    select 1 from public.events
    where events.id = attendees.event_id and events.owner_id = (select auth.uid())
  ));
