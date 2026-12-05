# Dev+ Code web

Next.js site for the Dev+ Code community: public upcoming events and workshops with a registration modal and
confirmation email, plus an admin area for events, posters (Cloudinary) and registrations (MongoDB).
Requirements: `docs/REQUIREMENTS.md`. Design: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Operations: [`docs/RUNBOOK.md`](docs/RUNBOOK.md). Open items: [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md).

## Install
```bash
npm install
cp .env.example .env.local   # then fill in the values (see Configure)
```

## Run
```bash
npm run migrate:indexes   # one-time per database, before first run/deploy (see below)
npm run seed:admin        # optional: creates the first admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
npm run dev               # http://localhost:3000
npm run build && npm start   # production
```

### One-time step: `npm run migrate:indexes`
Registration moved from logged-in users to public sign-up, so the unique index changes from (event, user) to
(event, email) plus a partial (event, user) (ADR-4). Run this once against every real database **before** deploying
this version. It reads `MONGODB_URI` from `.env.local`. It fails if existing data has two registrations with the same
event and email; fix those rows and rerun. It is safe to rerun.

## Test and quality gate
```bash
npm run lint
npm run typecheck
npm test
npm run build
```
Tests use an in-memory database and no network.

## Configure
All settings are environment variables (see `.env.example`; never commit `.env.local`).

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string (required) |
| `AUTH_SECRET` | Session signing secret, at least 32 random chars (required) |
| `APP_URL` | Public site URL, https in production |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Confirmation email. Without `SMTP_HOST` emails are skipped (`emailStatus: skipped`) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Poster upload (signed server-side) and delete |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Used only by `npm run seed:admin` |
| `SEO_INDEXING` | `false` blocks crawlers (staging) |
| `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_BING_VERIFICATION`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GTM_ID` | Optional SEO / analytics |

## Unverified until a human checks
Automated tests and the build cannot cover these. Check them on a real deployment or `npm run dev` with real credentials:
- [ ] Registration modal and event cards look right at 360px and 1280px widths.
- [ ] Hover, scroll reveal and page-transition animations feel right.
- [ ] With the OS "reduce motion" setting on, animations are removed or minimal.
- [ ] A real confirmation email arrives, is formatted correctly, and does not land in spam.
- [ ] A real Cloudinary poster upload works and the poster renders on the public pages.
- [ ] The poster crop on event cards looks acceptable for typical poster shapes.

## Architecture overview
Layers point inwards: pages and API routes (`src/app`) -> use cases (`src/services`: events, registration, rules,
confirmation email) -> infrastructure (`src/models`, `src/lib`: MongoDB, Cloudinary, SMTP). Pure rules in
`src/services/rules.ts` and the ports in `src/services/ports.ts` keep business logic free of framework code. Full
detail, data model, API contracts and ADRs: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Known gaps: [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md).

## Confirmation email template

The HTML lives in `src/services/confirmationEmail.ts`. Its animated banner is `public/email/header.gif`, rebuilt with
`node scripts/make-email-header.js`. Images load from https://www.devpluscode.com, so deploy after changing them.
