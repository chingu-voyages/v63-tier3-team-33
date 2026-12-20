# EventPlanner

EventPlanner helps organizers plan events, manage attendees, promote events with
AI, and measure how each event performed.

**Live app:** <https://v63-tier3-team-33.vercel.app>

Choose **Try the demo** to explore with sample events, without an account.

## Features

- **Events:** create, edit and search events from a dashboard with turnout totals.
- **Attendees:** add, edit and search attendees by name or registration ID, and
  check them in.
- **AI promotion:** generate an email and social caption, edit them, ask for
  revisions, and copy the result.
- **AI event report:** attendance, revenue and ticket sales with charts, plus AI
  insights and grouped recommendations.
- **Accounts and branding:** email or Google sign-in, password reset, and guided
  organisation, brand and event setup.
- **Installable app:** add EventPlanner to your home screen or desktop. A branded
  offline page appears when a full page navigation cannot reach the server.

## Additional features

| Feature | What it does |
| --- | --- |
| Guest demo | Each visitor gets a private trial account with sample data, deleted after 24 hours. |
| Event comparison | Compares registrations, attendance and targets across two or more completed events. Missing values show N/A. |
| Turnout by source | Shows registrations and check-ins for every promotional source, including "Unknown", and updates when either changes. |
| Verified AI numbers | The app calculates the figures and removes AI sentences that cite unsupported numbers. |

## Technology stack

- Next.js (App Router) and TypeScript
- Supabase for authentication, database and file storage
- Google Gemini for promotional copy and event insights
- Tailwind CSS
- Vercel for deployment; Jira for planning

## Local setup

You need Git, Node.js 26 or newer, and access to the team's Supabase project.

1. Clone the repository and install dependencies:
   ```sh
   git clone https://github.com/chingu-voyages/v63-tier3-team-33.git
   cd v63-tier3-team-33
   npm ci
   ```
2. Copy `.env.example` to `.env.local` and fill in the values it describes.
   Set `NEXT_PUBLIC_SITE_URL` to the public site URL for social previews on
   non-Vercel deployments. Never commit real credentials.
3. Apply the migrations in `supabase/migrations` to your Supabase project, in
   order (for example with `supabase db push`).
4. Start the app with `npm run dev` and open <http://localhost:3000>.

On Windows, open the project folder with an uppercase drive letter (`E:\`, not
`e:\`); otherwise `npm run build` fails on `/_global-error`.

## Installing and offline access

On supported browsers, use the browser's install option to add EventPlanner to
your device. On iOS, use Share > Add to Home Screen. Installation and the
service worker require HTTPS (or localhost), and the service worker is enabled
in production builds only.

An internet connection is required to view or change events and account data.
The service worker caches only the public offline page; it does not cache
authenticated pages, API responses, or changes made offline. Browser support and
install prompts vary by device.

## Commands

```sh
npm run dev        # Start the development server
npm run build      # Build for production
npm start          # Start the production build
npm test           # Run unit tests
npm run typecheck  # Check types
npm run lint       # Run ESLint
```

## Contributing

Create task branches from `development` and follow
[CONTRIBUTING.md](./CONTRIBUTING.md). `main` holds released code.

## Team documents

- [Contribution guidelines](./CONTRIBUTING.md)
- [Development workflow](./docs/development_workflow.md)
- [Team agreement](./docs/team_agreement.md)
- [Decision log](./docs/team_decision_log.md)
- [Auth setup (Supabase + Brevo)](./docs/auth_setup.md)
- [Onboarding setup (organisation and branding)](./docs/onboarding_setup.md)
- [Sign-in and guest demo setup](./docs/signin_setup.md)
- [Google sign-in setup](./docs/google_signin_setup.md)
- [Event management setup](./docs/event_management_setup.md)
- [Meeting templates](./docs)

## Credits

Event photos are from [Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license).

## Our Team

- Djombissi Mintsa Steve Daniels / [GitHub](https://github.com/DMSD003)
- Keside Ezeala / [GitHub](https://github.com/kcde) / [LinkedIn](https://www.linkedin.com/in/keside)
- Mikey Nichols / [GitHub](https://github.com/mnichols08) / [LinkedIn](https://linkedin.com/in/mnix-dev)
- Nadiia Lashtun / [GitHub](https://github.com/NadiiaLashtun) / [LinkedIn](https://www.linkedin.com/in/lashtun)
- Stanley Eze / [GitHub](https://github.com/Bigstan0) / [LinkedIn](https://linkedin.com/in/stanleyeze01)
