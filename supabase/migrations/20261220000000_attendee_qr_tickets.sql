alter table public.events
  add column qr_primary_color text check (qr_primary_color ~ '^#[0-9A-F]{6}$'),
  add column qr_secondary_color text check (qr_secondary_color ~ '^#[0-9A-F]{6}$'),
  add column qr_logo_path text check (
    qr_logo_path is null or (
      qr_logo_path like (owner_id::text || '/events/' || id::text || '/%')
      and char_length(qr_logo_path) <= 200
    )
  );

alter table public.attendees
  add column qr_token uuid not null default gen_random_uuid();

create unique index attendees_qr_token_idx on public.attendees (qr_token);
create index attendees_contact_email_idx on public.attendees (lower(btrim(contact)));

create function public.rotate_attendee_qr_token()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if lower(btrim(new.contact)) is distinct from lower(btrim(old.contact)) then
    new.qr_token := gen_random_uuid();
  end if;
  return new;
end;
$$;

create trigger rotate_attendee_qr_token
  before update of contact on public.attendees
  for each row execute function public.rotate_attendee_qr_token();

revoke all on function public.rotate_attendee_qr_token() from public, anon, authenticated;

-- A guest may see only tickets addressed to their confirmed account email.
-- The table itself remains inaccessible to guests.
create function public.my_attendee_tickets()
returns table (
  registration_id text, event_id uuid, attendee_name text, qr_token uuid,
  event_name text, event_date date, event_time time without time zone,
  location text, checked_in_at timestamptz, primary_color text,
  secondary_color text, logo_path text
)
language sql
stable
security definer set search_path = ''
as $$
  select a.registration_id, e.id, a.name, a.qr_token, e.name, e.event_date,
    e.event_time, e.location, a.checked_in_at, coalesce(e.qr_primary_color, o.primary_color),
    coalesce(e.qr_secondary_color, o.secondary_color), coalesce(e.qr_logo_path, o.logo_path)
  from auth.users u
  join public.profiles p on p.id = u.id and p.role = 'guest'
  join public.attendees a on lower(btrim(a.contact)) = lower(btrim(u.email))
  join public.events e on e.id = a.event_id
  left join public.organisations o on o.owner_id = e.owner_id
  where u.id = (select auth.uid())
    and u.email_confirmed_at is not null
    and u.email is not null
    and coalesce(u.is_anonymous, false) = false
  order by e.event_date, e.event_time, a.registration_id;
$$;

revoke all on function public.my_attendee_tickets() from public, anon, authenticated;
grant execute on function public.my_attendee_tickets() to authenticated;
