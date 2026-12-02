# Onboarding setup: organisation and branding

Organizers complete two onboarding steps before event settings:

1. **Organisation Setup** (`/onboarding/organisation`) saves the organisation's
   name, type, website and about text.
2. **Brand Customization** (`/onboarding/brand`) saves the brand name, the two
   brand colours, the font and an optional logo.

Both steps are saved to the shared Supabase project, using the Organizer's own
session, so row-level security decides who can read or change what.

## One-time project setup

Run the migration once in the shared project: SQL Editor → paste
`supabase/migrations/20261202000000_organisations_and_branding.sql` → Run (or
`supabase db push` if you use the CLI). It creates:

- the `public.organisations` table (one row per Organizer) and its policies;
- the public `organisation-logos` storage bucket, with its 2MB limit, its three
  allowed types and its upload policies.

No dashboard settings are needed.

**Run it before deploying this code.** Until the table exists, Organizer sign-in
and the onboarding pages fail with an error, because both read the table.

## How it works

| Thing | Where it lives |
| --- | --- |
| Organisation Setup done | An `organisations` row exists for the Organizer |
| Brand Customization done | `organisations.branding_saved_at` is set |
| Logo | `organisation-logos/<owner id>/<random>.<png\|jpg\|svg>`, and `organisations.logo_path` |
| Reads and writes | `lib/onboarding/data.ts`, run as the signed-in user |
| Save order and logo cleanup | `lib/onboarding/branding-save.ts` (unit tested), using the store in `data.ts` |
| Which step comes next | `lib/onboarding/rules.ts` (`nextOnboardingPath`), called by `lib/onboarding/progress.ts` |

Saving Step 1 again updates the same row, and leaves the branding alone. Saving
Step 2 with a new logo uploads it first, then deletes the logo it replaces, but
only after the row points at the new one.

When an Organizer signs in (password, Google, or Continue as Guest), they land on
their next unfinished step. Finished steps aren't repeated. Other roles still go
to their own home page.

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

## Known gaps

- Public event pages can't read branding yet. Row-level security only lets the
  owner and admins read `organisations`. The event pages ticket will need a public read path
  limited to the brand columns (for example a view or a security definer
  function).
- Event Settings (Step 3) doesn't exist yet, so after Step 2 the next step
  resolves to `/onboarding/event-settings`, which returns 404 until that ticket
  lands. When it does, it should add its own completion marker to
  `nextOnboardingPath`.
