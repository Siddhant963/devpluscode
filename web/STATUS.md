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

## Redesign pass 1 (design system + animation engine)
Built: dark/light/system themes (tokens in globals.css, no-flash script, persisted, animated switch), central asset config (`src/lib/assets.ts`) using the supplied logo and four team photos, glass UI, GSAP utilities (Reveal, Counter, Magnetic, Tilt, scroll progress, cursor follower), lazy-loaded Three.js hero (pauses offscreen, static frame for reduced motion, fewer nodes on weak devices, disposes resources), horizontal rails (drag, arrows, keyboard), responsive navbar with mobile drawer, leadership cards (Aman Singh and Siddhant Dubey as Founders), redesigned home and about.
Verified: typecheck, lint (1 cosmetic warning), 14 tests, production build, all routes and image assets return 200.
NOT verified: nothing was viewed in a browser (extension not connected), so visuals, both themes, mobile layout, animation smoothness, console errors and performance are untested.
Not built from the brief: Workshops/Hackathons/Community/Blog pages (nav only lists existing routes), historical event pages, G-Shock and campus guidance events (unverified, not published), Google Meet access, admin CMS, page transitions, pinned storytelling sections, privacy/terms pages.
Logo note: the supplied logo carries the line "We are Incognito", not "Learn. Build. Automate. Grow."; used unchanged on a white badge.

## Phase 9 SEO (technical foundation)
Built and verified against the production build: central SEO config (`src/lib/seo.ts`), unique titles/descriptions/canonicals/Open Graph on home, about, events, event detail and contact; JSON-LD for Organization (with Instagram/LinkedIn sameAs, Jabalpur origin, founders), WebSite, BreadcrumbList, Person and Event (online events point at the public page, never a private meeting link); dynamic robots.txt and sitemap.xml (published events, past events stay indexed); noindex on login/signup and on filtered /events URLs (canonical to /events); custom 404; GA4 loads only when NEXT_PUBLIC_GA_ID is set and indexing is enabled; staging/localhost is blocked unless SEO_INDEXING=true on a real APP_URL. 21 tests pass. Keyword mapping: `docs/seo/KEYWORDS.md` (candidate keywords only, no volume data).
Homepage H1 now follows the SEO brief ("Connect, Learn & Build with Dev+ Code: Jabalpur's Technology Community."); the earlier headline is kept as the line beneath it.
NOT done (depends on features or accounts that do not exist yet): blog, technologies/workshops/hackathons/community pages, admin SEO editor and SEO dashboard, Search Console/Bing/GA4 reporting (needs your accounts), redirects, Rich Results validation (needs a public URL), Core Web Vitals audit, a real 1200x630 social image (the logo is only 200x200), cookie-consent for GA4, Google Business Profile guidance, link-building and 90-day roadmap documents.
