# Manual event management

Apply the migrations in order before deploying this feature, including
`supabase/migrations/20261213000000_create_events.sql` and
`supabase/migrations/20261214000000_event_reports.sql` (for example with
`supabase db push`). The events table uses row-level security so a signed-in
organizer or admin can only read and change their own events.

The dashboard and Events page list the current organizer's events. Create and
edit forms save the event name, date, time and location, plus an optional
description and expected attendance. Dates and times are stored as entered,
without a time zone. The list treats events dated today or later (using the
server's UTC date) as upcoming and orders them before past events.

Organizers add attendees manually. When an organizer's Event Settings use
**Open Registration**, guests can also register themselves for their upcoming
events (see "Guests finding and joining events" below).

Each event has a type: Conference, Workshop, Webinar, Networking, Trade Show,
Seminar or Other. Organizers choose it on the create and edit forms, and it is
stored in `events.category`. Events created before types existed are "Other"
until their organizer edits them. AI suggestions never set the type.

## AI event suggestions

Set the server-only `NEXT_GEMINI_API_KEY` to enable suggestions on the create
event form. After agreeing to share a brief with Google Gemini, organizers can
review and apply suggestions one field at a time; existing values are only
replaced when the corresponding suggestion is selected. Verify all suggestions,
including dates and locations, before saving. Only the brief is sent to Gemini,
not the other form fields. Do not include sensitive, personal or confidential
information. The Google data-use and regional restrictions described below
also apply.

Successful responses for the same brief are cached in memory on the current
page, up to 20 briefs. Failures are not cached; leaving or reloading the page
clears the cache. Suggestions and briefs are not saved as events automatically.

The dashboard and Events page also total registrations and check-ins, so both
need the attendee migrations described below. An event without an attendee list
uses the totals entered for comparison instead.

## Managing attendees

Apply `supabase/migrations/20261219000000_create_attendees.sql`. On an event's
details page, add attendees, edit them in place, and search by name or
registration ID. The database generates each registration ID, and it never
changes. Attendees are owner-scoped and deleted with their event.

## Turnout by source

Apply `supabase/migrations/20261219010000_attendee_check_ins.sql`. Check
attendees in (or undo it) from the attendee list. The event's details page then
shows registrations, check-ins and check-in rate for each source. Checking
someone in or changing a source updates the summary.

Organizers pick each attendee's source from a fixed list: Email, Social Media,
Referral, Search or Other. A registration saved without one is recorded as
"Unknown". Sources typed as free text before this list existed are shown under
the matching option (ignoring case and outer spaces) or, if none matches, under
"Other". Editing such an attendee saves the shown option. The list lives in
`SOURCE_OPTIONS` in `lib/attendees/rules.ts`.

## QR tickets and phone check-in

Apply `supabase/migrations/20261220000000_attendee_qr_tickets.sql`. Enter the
guest's account email as the attendee contact. A guest with that confirmed email
can view and print their tickets from the dashboard. Matching ignores case and
surrounding spaces, but requires the complete email. Phone numbers and other
contact text cannot be matched. Changing the contact or account email changes
who can see the ticket. A changed attendee contact also invalidates the old QR
code; treat the printed code as a private bearer ticket.

On the event details page, choose **Scan attendee QR codes**. On a phone, start
the camera and allow its permission. On a desktop, scan the displayed link
with a phone, then sign in as the same event owner if prompted. Camera access
requires HTTPS (or localhost) and a supported browser. The scanner accepts
only tickets for that owner's event and reports repeat check-ins. Manual
check-in remains available. A phone cannot reach a desktop's `localhost` URL;
use an HTTPS address that is reachable from the phone.

Choose **Customize event QR branding** on an event to upload an event logo and
select event colors. Without an event override, ticket and scanner codes inherit
the organizer's organization logo and colors. If no logo is saved, the code is
shown without one and a notice explains why. If the colors are not dark enough
on white, black is used for reliable scanning. Designs are selected
from stable random-looking presets, and Symbology verifies each QR before it is
displayed. A failed logo load or verification is reported instead of printing
an unverified code. QR generation and camera decoding run in the browser; the
scanner-link QR contains a public page URL, not a session or credential.

## Guests finding and joining events

Apply both migrations, in order, **before deploying this version**:

1. `supabase/migrations/20261224000000_event_categories_and_guest_events.sql`
   adds `events.category`.
2. `supabase/migrations/20261225000000_event_places_and_open_registration.sql`
   adds the event city (`place_name`, `latitude`, `longitude`), replaces
   `my_invited_events()` with `public.guest_events()`, and adds
   `public.register_for_event()`.

The app reads the new columns and functions, so the organizer pages, the
guest pages and the trial's sample data fail until both are applied.

### What a guest sees

**Events** in the sidebar lists:

- every event the guest is registered for, past or upcoming. Matching uses the
  ticket rules above: Guest role, confirmed email, complete address, ignoring
  case and surrounding spaces;
- upcoming events whose organizer chose **Open Registration** in Event
  Settings. Organizers who never saved Event Settings, trial (demo) accounts and
  disabled accounts count as invite only, so their events stay hidden.

Guests still cannot read the `events` or `attendees` tables. `guest_events()` is
the only way in, and it requires the Guest role, an active account and an
unexpired trial. Opening any other event shows the not-found page (HTTP 200
with a `noindex` tag, because the page streams).

The **Dashboard** lists only the events the guest is registered for, with their
tickets. With none, it asks them to have an organizer add their account email,
or to browse and register on **Events**.

### Registering

An open event shows **Register** in the list and on its details page. The
guest's profile name and confirmed account email are added to the attendee list
with the source "Self-registration", which creates their ticket. Registering
again returns the same registration. Organizers see these attendees in their
list as usual, and can edit or remove them. Guests cannot register for past
events, invite-only events or events they can't see.

### Filters

Guests can combine:

- **Location text:** matches what the organizer typed or the event's city,
  ignoring case and surrounding spaces.
- **Near city:** search for a city, pick it, then choose "In this city" (within
  25 km) or within 50, 100, 250 or 500 km. Matching events are ordered nearest
  first and show their distance. Distance is a straight line between city
  centres, not travel distance. Events without a city (online events, and events
  saved before this version until their organizer adds one) are hidden while a
  city is picked.
- **Type:** only the types among the listed events.

The count reads "Showing X of Y events". **Clear filters** resets everything.

### Event city and the place search

On the create and edit forms, organizers can pick the event's city with **Find
city**. The free-text Location field is unchanged. Searches run only when
**Find city** or Enter is pressed, never while typing. The server looks up cities with the
[Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
(GeoNames data) and caches each search for a day. No API key is needed.

Before deploying, note Open-Meteo's terms:

- The free API is for **non-commercial use only**, limited to 10,000 calls a
  day, 5,000 an hour and 600 a minute. Shared hosting IPs may be limited sooner.
  A commercial deployment needs a paid plan (a different host and an API key in
  `lib/events/places.ts`).
- The data is CC BY 4.0. Every screen that shows place results links to
  Open-Meteo, and that link must stay.
- If the service is down, **Find city** shows an error; everything else,
  including text filters, keeps working.

## Comparing completed events

Apply `supabase/migrations/20261215000000_event_comparison_data.sql`. On an
event's details page, confirm the actual end time in UTC and the start's UTC
offset, then optionally enter registration and actual attendance totals. This
marks the event available for comparison without requiring an AI report.
Comparison data is saved independently of the AI report; when first entered,
attendance is prefilled from an existing report if available. The target is the
event's current expected attendance. Editing an event's start can make its
previously confirmed end invalid; reconfirm it to compare the event.

Event comparison is for organizers and admins only. Guests don't see the
**Event Comparison** sidebar link, and opening `/events/compare` sends them to
their dashboard.

Select two or more completed events from **Events > Compare events**.
Attendance rate is actual attendance divided by registrations, multiplied by
100. A missing attendance or missing/zero registrations displays N/A, rather
than assuming a result. Missing counts and targets also display N/A. The
organizer is responsible for accurate end times, offsets and totals. Comparison
data is owner-scoped and deleted with its event.

## Post-event analysis

Set the server-only `NEXT_GEMINI_API_KEY` environment variable to enable Gemini
3.8 Flash analysis. When Gemini 3.8 Flash is overloaded, rate limited, replies
with a timeout (HTTP 408) or doesn't answer within 30 seconds, the request is retried once with Gemini 3.5
Flash, which gets 60 seconds (this also applies to promotional drafts).

On an event's details page, the organizer supplies the actual end time in UTC, the start time's UTC offset, and any available
aggregate metrics. The app checks that the end is after the start and not in
the future; the organizer is responsible for providing the actual end time
and the correct offset, including daylight saving time. Existing event start
times have no stored time zone. Expected
attendance is included as a separate planned value, never as actual attendance.
The optional engagement count is the number of distinct attendees who
participated in at least one event activity. The analysis covers overall
performance, strengths, improvements, attendance, demographics, revenue,
engagement and recommendations; it identifies missing data rather than
assuming results. Recommendations are grouped into increasing attendance,
improving revenue and audience targeting, with two to four actions each that
cite the submitted figures. Actions that don't quote at least one submitted
figure (commas and currency symbols are ignored; age-group labels like "18–24"
don't count) are dropped. If fewer than two remain in a group, no report is
saved and the organizer is asked to try again. A group stays empty, with a note asking for the
missing data, when actual attendance, revenue or the age breakdown wasn't
entered. Reports saved before grouped recommendations still show their single
recommendations paragraph. The event dashboard displays submitted numbers
separately from AI insights. The latest report and its submitted metrics are saved together
and can be reviewed later; generating another report replaces both. Deleting
the event deletes its report. Database row-level security restricts report
access to the event's authorized owner.

The app, not the AI, calculates attendance rate (attendance divided by tickets
sold), expected versus actual attendance, percent of capacity sold, no-shows, unsold
tickets and revenue per attendee. A figure shows N/A when a number it needs is missing or zero. The
AI receives these figures, and any sentence in its report citing a number that
was neither submitted nor calculated is removed before saving. This check does
not cover numbers written as words. Reports saved earlier keep their AI text.

Only the entered numbers, the figures calculated from them, currency code, and
saved expected attendance are sent to Google; the event name, location and description are not. Google's Gemini
free tier may use submissions to improve its products, and human reviewers may
process them. Organizers must have permission to share the aggregate data and
should not submit sensitive, personal or confidential information. See Google's
Gemini API pricing and terms for current data-use and quota details.
Google's terms also restrict making unpaid API clients available to users in
the EEA, Switzerland and the UK; review the applicable terms before deployment.

Unsaved forms warn on in-app Back and Forward in browsers supporting the
Navigation API, and use the browser's unload warning for full-page exits.
Older browsers without the Navigation API cannot warn on in-app history
navigation.

## Promotional drafts

On an event's details page, enter a target audience, event purpose, tone, call
to action and registration link to generate an email subject and body and a
social media caption. An event name, date, time and location are required;
edit the event if any are missing or incorrect. The confirmed details and
registration link are inserted into both drafts by the application. Review
all generated copy for accuracy before sharing it. Drafts and registration
links are not saved and are lost when leaving or reloading the page.
Calls to action may include booking urgency such as "book today" or "register
on Friday" and numbers from the brief. Enter event dates, times and links in
the event details or registration link field instead of the brief; obvious
conflicts are rejected before contacting Gemini. Confirmed logistics and the
requested call to action are added to each available draft by the application.
Potentially incomplete or unverified AI output is displayed with a warning
rather than discarded. These checks cannot identify every invented claim; always
review the copy. A warning appears if the complete social caption exceeds 280
characters; platform-specific limits may differ.

Organizers can edit the subject, email body and social caption, copy each one,
or ask for a revision such as "make it shorter". A revision sends the current
copy and the request to Gemini. Confirmed event detail lines that have not been
edited are held back and restored word for word; edited lines are sent as part
of the copy. A failed request leaves the current edits in place.

When generating drafts, the brief is sent to Google Gemini using `NEXT_GEMINI_API_KEY`. The saved event
details and registration link are not sent, unless included in the brief.
Organizers must have permission to share the brief and should not submit
sensitive, personal or confidential information. The Google data-use and
regional restrictions described above also apply to promotional drafts.
