-- Auth inserts and trial reactivation are serialized in the same transaction
-- that creates the user, so a failed insert never leaves a reservation behind.
create function public.enforce_trial_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_trials bigint;
  cutoff timestamp with time zone;
begin
  if new.raw_app_meta_data -> 'trial' is distinct from 'true'::jsonb then
    return new;
  end if;

  if tg_op = 'UPDATE'
    and old.raw_app_meta_data -> 'trial' = 'true'::jsonb
    and old.created_at is not distinct from new.created_at then
    return new;
  end if;

  if new.created_at is null then
    raise exception 'Trial creation requires a creation timestamp';
  end if;
  if new.created_at <= clock_timestamp() - interval '24 hours' then
    return new;
  end if;

  -- A fresh statement snapshot after waiting for the lock is essential.
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'Trial creation requires read committed isolation';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(731992443, 1);

  cutoff := clock_timestamp() - interval '24 hours';
  if new.created_at <= cutoff then
    return new;
  end if;
  select count(*) into active_trials
  from auth.users
  where raw_app_meta_data -> 'trial' = 'true'::jsonb
    and created_at > cutoff
    and id is distinct from new.id;

  if active_trials >= 50 then
    raise exception 'Trial capacity reached';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_trial_capacity() from public;

create trigger enforce_trial_capacity
before insert or update of raw_app_meta_data, created_at on auth.users
for each row execute function public.enforce_trial_capacity();
