-- Earlier versions did not persist Step 3 or record its completion. Preserve
-- existing branded organisations as completed; their missing settings remain
-- null until the owner saves them.
alter table public.organisations
  add column event_settings jsonb,
  add column event_settings_completed_at timestamptz,
  add constraint organisations_event_settings_object
    check (event_settings is null or jsonb_typeof(event_settings) = 'object');

update public.organisations
set event_settings_completed_at = branding_saved_at
where branding_saved_at is not null;
