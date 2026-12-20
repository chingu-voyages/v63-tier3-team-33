-- Run against an empty, migrated disposable database with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
select ('d1000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
  now(), '{"role":"manager","full_name":"Fixture"}', '{"trial":true}'
from generate_series(1, 49) n;

-- Expired trials and ordinary users do not consume trial capacity.
insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data) values
  ('d1000000-0000-4000-8000-000000000051', now() - interval '24 hours',
    '{"role":"manager","full_name":"Expired"}', '{"trial":true}'),
  ('d1000000-0000-4000-8000-000000000052', now(),
    '{"role":"manager","full_name":"Ordinary"}', '{}');

-- A failed transaction does not reserve a place.
do $$
begin
  begin
    insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
    values ('d1000000-0000-4000-8000-000000000050', now(),
      '{"role":"manager","full_name":"Rollback"}', '{"trial":true}');
    raise exception 'rollback fixture';
  exception when raise_exception then
    if sqlerrm <> 'rollback fixture' then raise; end if;
  end;
end $$;

insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
values ('d1000000-0000-4000-8000-000000000050', now(),
  '{"role":"manager","full_name":"Last place"}', '{"trial":true}');

do $$
begin
  begin
    insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
    values ('d1000000-0000-4000-8000-000000000053', now(),
      '{"role":"manager","full_name":"Over capacity"}', '{"trial":true}');
    raise exception 'Capacity check did not reject insert';
  exception when raise_exception then
    if sqlerrm <> 'Trial capacity reached' then raise; end if;
  end;

  begin
    update auth.users set raw_app_meta_data = '{"trial":true}'
    where id = 'd1000000-0000-4000-8000-000000000052';
    raise exception 'Capacity check did not reject trial conversion';
  exception when raise_exception then
    if sqlerrm <> 'Trial capacity reached' then raise; end if;
  end;

  begin
    update auth.users set created_at = now()
    where id = 'd1000000-0000-4000-8000-000000000051';
    raise exception 'Capacity check did not reject reactivation';
  exception when raise_exception then
    if sqlerrm <> 'Trial capacity reached' then raise; end if;
  end;
end $$;

-- Once a trial expires, a new one can take its place.
update auth.users set created_at = now() - interval '24 hours'
where id = 'd1000000-0000-4000-8000-000000000001';
insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
values ('d1000000-0000-4000-8000-000000000053', now(),
  '{"role":"manager","full_name":"Replacement"}', '{"trial":true}');

rollback;

begin isolation level repeatable read;
do $$
begin
  begin
    insert into auth.users (id, created_at, raw_user_meta_data, raw_app_meta_data)
    values ('d1000000-0000-4000-8000-000000000054', now(),
      '{"role":"manager","full_name":"Isolation"}', '{"trial":true}');
    raise exception 'Unsafe isolation was accepted';
  exception when raise_exception then
    if sqlerrm <> 'Trial creation requires read committed isolation' then raise; end if;
  end;
end $$;
rollback;
