# Manual event management

Apply the migrations in order before deploying this feature, including
`supabase/migrations/20261213000000_create_events.sql` (for example with
`supabase db push`). The events table uses row-level security so a signed-in
organizer or admin can only read and change their own events.

The dashboard and Events page list the current organizer's events. Create and
edit forms save the event name, date, time and location, plus an optional
description and expected attendance. Dates and times are stored as entered,
without a time zone. The list treats events dated today or later (using the
server's UTC date) as upcoming and orders them before past events.

The existing guest dashboard remains unchanged. AI generation, registrations,
check-in and analytics are not part of this workflow.

Unsaved forms warn on in-app Back and Forward in browsers supporting the
Navigation API, and use the browser's unload warning for full-page exits.
Older browsers without the Navigation API cannot warn on in-app history
navigation.
