# Onboarding setup: organisation, branding and event settings

Organizers complete three onboarding steps:

1. **Organisation Setup** (`/onboarding/organisation`) saves the organisation's
   name, type, website and about text.
2. **Brand Customization** (`/onboarding/brand`) saves the brand name, the two
   brand colours, the font and an optional logo.
3. **Event Settings** (`/onboarding/event-settings`) saves event preferences,
   notification choices, registration mode, check-in and source tracking.

All steps are saved to the shared Supabase project, using the Organizer's own
session, so row-level security decides who can read or change what.

## One-time project setup

Apply the migrations in order (`supabase db push` if you use the CLI). The
organisation and branding migration creates:

- the `public.organisations` table (one row per Organizer) and its policies;
- the public `organisation-logos` storage bucket, with its 2MB limit, its three
  allowed types and its upload policies.

The event-settings migration,
`supabase/migrations/20261220010000_organisation_event_settings.sql`, adds
settings and a completion marker to each organisation without changing its
existing ownership policies. No dashboard settings are needed.

**Apply the migrations before deploying this code.** Until the new columns
exist, Organizer sign-in and the onboarding pages fail with an error.

## How it works

| Thing | Where it lives |
| --- | --- |
| Organisation Setup done | An `organisations` row exists for the Organizer |
| Brand Customization done | `organisations.branding_saved_at` is set |
| Event Settings | `organisations.event_settings`, with completion in `event_settings_completed_at` |
| Logo | `organisation-logos/<owner id>/<random>.<png\|jpg\|svg>`, and `organisations.logo_path` |
| Reads and writes | `lib/onboarding/data.ts`, run as the signed-in user |
| Save order and logo cleanup | `lib/onboarding/branding-save.ts` (unit tested), using the store in `data.ts` |
| Which step comes next | `lib/onboarding/rules.ts` (`nextOnboardingPath`), called by `lib/onboarding/progress.ts` |

Saving Step 1 again updates the same row, and leaves the branding alone. Saving
Step 2 with a new logo uploads it first, then deletes the logo it replaces, but
only after the row points at the new one.

When an Organizer signs in (password or Google), they land on
their next unfinished step. Finished steps aren't repeated. Other roles still go
to their own home page. A returning Organizer can revisit Event Settings to
update the saved values. A failed save keeps the entered values and shows an error.

**Onboarding is required before creating events.** An Organizer can leave with
"Back to Dashboard", but until all three steps are saved:

- the Dashboard and Events pages show a "Finish setting up your organisation"
  banner linking to their next unfinished step;
- `/events/new`, creating an event (`submitEvent` without an id) and AI event
  suggestions redirect to that step with `?required=event`, which shows a note
  explaining why. `requireOnboardingForEvents()` in `lib/onboarding/progress.ts`
  does the check; call it in any new event-creation page or Server Action.

Editing existing events still works, and admins and guests are never asked to
onboard. Trial accounts are seeded with finished onboarding.

The old Step 3 never saved settings or recorded completion, so the migration
cannot distinguish an Organizer who completed it from one who stopped after
branding. To avoid repeating onboarding for existing users, it marks all
previously branded organisations complete. Their settings remain empty until
saved, and the form uses its existing defaults. Organisations without branding
still resume at the appropriate earlier step.

## Localization: spelling and default currency

The app is English only, but adapts to where the reader is. `lib/locale/` holds
the helper:

| File | Use it for |
| --- | --- |
| `lib/locale/rules.ts` | Pure rules (unit tested): `resolveLocale`, `spellingForLocale`, `localizeSpelling`, `localizeMessages`, `defaultCurrency` |
| `lib/locale/request.ts` | Server: `getRequestLocale()` reads the `Accept-Language` header; `localized(text)` |
| `lib/locale/browser.ts` | Client: `useBrowserLocale()`, `useBrowserTimeZone()`, `useBrowserSpelling()` |
| `app/_components/localized.tsx` | `<Localized text="..." />` in Server Components; brings its own Suspense boundary |

**Spelling.** Write user-facing text with "organisation". `localizeSpelling`
turns it into "organization" for readers in the US, its territories, and other
-ize countries (Canada, the Philippines, Liberia), and leaves it for everyone
else, including when the browser sends no language. It only changes
"organisation(s)" and "organisational", so "organizer", URLs and code names stay
as written. Client Components take a `spelling` prop from their page (via
`getRequestLocale()`); text made only in the browser uses `useBrowserSpelling()`.

**Default currency.** A new Organizer's Event Settings preselect a currency from
`defaultCurrency`: the region in their locale (`en-GB` → GBP), then their
browser timezone (`Africa/Lagos` → NGN), then the language's likeliest region
(`de` → EUR), then USD. Only supported currencies are chosen. Saved settings are
never changed.

Reading the request header makes that part of a page dynamic, so call
`getRequestLocale()` inside an existing `<Suspense>` boundary, or use
`<Localized>`. Page titles (`metadata`) stay in the default spelling, so pages
remain partially prerendered.

## Logo rules

- PNG, JPG or SVG, up to 2MB.
- Checked in the browser, then on the server by the file's contents (not just
  its name or type), and finally by the bucket's own limits.
- SVG files are checked with a deny-list: no script, foreignObject, iframe,
  embed or object elements, no event-handler attributes, no `javascript:` or
  `data:text/html` links, and no entity declarations. It is not a full
  sanitiser, so keep logos rendered as `<img>` only.
- Logos are public, because public event pages will show them. Only the owner
  can upload or delete their own logo.

## Migration workflow

- Every file in `supabase/migrations/` must have a unique 14-digit numeric
  prefix. New schema changes are new migrations with a new version.
- Existing migration files should not be renamed after the SQL has been applied
  through Supabase CLI migration history.
- For this project, the shared database's existing migrations were originally
  applied manually in the Supabase SQL Editor. Renamed local repository files
  are for fresh CLI-created databases and must not be sent to the shared
  database as a second application of the same SQL.
- Test the sequence locally with `supabase db reset`, then run the relevant
  files in `supabase/tests/` with `psql -v ON_ERROR_STOP=1`.
- Apply new migrations to the shared project through the project's established
  manual SQL Editor process; this repository does not configure automated remote
  migration deployment or `supabase db push`.

## Known gaps

- Public event pages can't read branding yet. Row-level security only lets the
  owner and admins read `organisations`. The event pages ticket will need a public read path
  limited to the brand columns (for example a view or a security definer
  function).
