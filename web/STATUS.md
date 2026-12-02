# Dev+ Code platform: development report

Stack: Next.js 16 (App Router) + TypeScript + Tailwind v4 + MongoDB/Mongoose. Auth: signed JWT in an httpOnly cookie, bcrypt (cost 12), user reloaded from the DB on every request so role changes and suspensions apply immediately.

## Run it
1. `cp .env.example .env.local` and fill in `MONGODB_URI` and `AUTH_SECRET` (32+ chars).
2. `npm install && npm run dev`
3. First admin: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ chars), then `npm run seed:admin`.
4. Checks: `npm test`, `npm run typecheck`, `npm run build`.

## Done and verified (14 tests pass, typecheck clean, production build passes)
- RBAC: `member`, `volunteer`, `workshop_manager`, `event_manager`, `admin`, `super_admin`, enforced in the API (`requirePermission`).
- Auth: signup, login, logout and `me`, with rate limiting. Public signup can never set a role.
- Events: public list with filters and pagination (`GET /api/events`), admin create (`POST /api/events`) with an audit log entry.
- Registration engine: deadline and publish checks, required custom fields, DB-enforced uniqueness per (event, user), atomic seat claiming (tested with 10 concurrent registrations on 3 seats), waitlist, promotion on cancellation, unique registration IDs and a QR on confirmation.
- Check-in: `POST /api/admin/events/:id/checkin` (confirmed to attended, once only).
- Contact inquiries stored in the DB.
- Public pages: `/`, `/about`, `/events`, `/events/[slug]` with a working register panel, `/login`, `/signup`, `/contact`.

## Not built yet
Workshops, hackathons (teams, submissions, judging), gallery, community page, member dashboard, the entire admin UI and content management, event edit/archive/publish and CSV export endpoints, QR *scanner* UI, email verification, forgot/reset password, email sending, Cloudinary uploads, newsletter, testimonials, certificates, sitemap/robots, analytics, deployment guide. The 10 Phase 7 test categories beyond the registration and RBAC tests are also open.

## Blocked on inputs from you
- **Original logo:** I couldn't fetch the Instagram or LinkedIn assets. `src/components/Logo.tsx` is a plain text wordmark until you supply the file. I did not design a replacement.
- Photos for the four leaders, SMTP credentials, a Cloudinary account, and a real MongoDB URI (Atlas or hosted).
- The `/about` page uses only the facts you gave, with no dates. Homepage stats are hard-coded from your brief until the settings collection and admin UI exist.

## Known limitations
- The rate limiter is in-memory (per instance); use Redis for multi-instance deployments.
- `npm audit` reports issues only in dev-only test tooling (vitest/tinypool); nothing ships to production.
- The workspace is inside your home-directory git repo, and nothing has been committed.
