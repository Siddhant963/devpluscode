# Architecture: Events, Registrations, Admin panel

Read `node_modules/next/dist/docs/` before touching Next.js APIs (AGENTS.md: this is Next 16 / React 19.3, not the version most people know).

## 1. Context and approach
- Extend the existing modular monolith in place. Same stack, same folders, same conventions (`handle()` + `json()` routes, zod at the boundary, Mongoose models, `services/` for use cases).
- The repo already has: JWT-cookie auth + RBAC (`requirePermission`), `Event` and `Registration` models, public `/events`, `lib/ist.ts`, `smtpEnv()`, `cloudinaryEnv()`, `nodemailer`, GSAP `Reveal`, and a global reduced-motion rule. It has no admin UI, no mail sending, no Cloudinary code and no public registration.
- New work: admin pages and APIs, signed Cloudinary upload, public email-keyed registration, confirmation mail, a poster/Register card and modal, page transitions.

## 2. Tech stack (no new runtime dependencies)
| Need | Choice | Why |
|---|---|---|
| App, API | Next.js 16 route handlers + server components (existing) | Already there. |
| DB | MongoDB / Mongoose (existing) | Already there. |
| Validation | zod (existing) | One schema per boundary. |
| Image upload | Signed browser -> Cloudinary upload; signature made with `node:crypto`; delete with one signed `fetch` | No SDK, no 4.5 MB body limit, cheap. |
| Email | `nodemailer` over `smtpEnv()` (existing deps) | Reuses the client's SMTP. |
| Time | `lib/ist.ts` (existing) | Already tested. |
| Modal | Native `<dialog>` + CSS transitions | Focus trap, Escape and a11y for free, zero JS libs. |
| Scroll reveal | Existing `Reveal` (GSAP, already bundled) | No new weight. |
| Page transitions | React `<ViewTransition>` + CSS | Built into the installed React/Next, no config. |
| Tests | vitest + mongodb-memory-server (existing) | In-memory DB, no production data. |

## 3. Folder / module structure
Layers, inward only: `app` (interface) -> `services` (use cases) -> `models` / `lib` (infrastructure). Services depend on the ports in `services/ports.ts`, never on `nodemailer` or `fetch` directly. No cycles.

```
src/
  app/
    admin/layout.tsx                      guard: login + permission, else redirect/403
    admin/events/page.tsx                 list all items
    admin/events/new/page.tsx             create
    admin/events/[id]/edit/page.tsx       edit + delete
    admin/events/[id]/registrations/page.tsx
    api/admin/events/route.ts             GET list, POST create
    api/admin/events/[id]/route.ts        PATCH, DELETE
    api/admin/events/[id]/registrations/route.ts   GET
    api/admin/uploads/sign/route.ts       POST signed params
    api/events/route.ts                   GET only (POST moves to admin)
    api/events/[slug]/register/route.ts   POST public (DELETE removed)
    template/layout changes               <ViewTransition> around {children}
  components/
    admin/EventForm.tsx, PosterUploader.tsx, DeleteEventButton.tsx   (client)
    EventCard.tsx          poster, description, Register button (modified)
    RegisterModal.tsx      <dialog> + form (client; replaces RegisterPanel.tsx)
    UpcomingEvents.tsx     grid + Reveal, used by home and /events
  services/
    ports.ts               interfaces Mailer, ImageStore
    rules.ts               (existing) assertOpen, newRegId; checkAnswers kept as is
    events.ts              createEvent, updateEvent, deleteEvent, listAdmin, listUpcoming
    registration.ts        registerForEvent (modified), checkIn (kept), listRegistrations
    notifyRegistration.ts  registerAndNotify: save, then mail; mail errors are logged only
    confirmationEmail.ts   pure: build subject/text/html (escaped)
  lib/
    schemas.ts             zod: eventInput, registrationInput, uploadSignRequest
    cloudinary.ts          ImageStore impl: signUpload, destroy, isOwnedUrl
    mailer.ts              Mailer impl over nodemailer (logs instead if no SMTP_HOST)
    deps.ts                builds real Mailer/ImageStore for route handlers
  models/                  Event.ts, Registration.ts (modified)
scripts/migrate-registration-indexes.ts   one-off Registration.syncIndexes()
tests/                     see section 8
```
- Domain rules (open/closed, capacity) stay in `services/rules.ts`. Routes only parse, authorise, call a service and map errors.
- Routes get ports from `lib/deps.ts`; tests pass fakes directly to services.

## 4. Data model
**Event** (existing, additions marked +)
| Field | Notes |
|---|---|
| title, slug (unique), description, mode, venue, startsAt, endsAt?, status | as today; `status` published/draft/archived |
| + type | `event` \| `workshop`, required, default `event` |
| category | derived from `type` in `services/events.ts` (A5) |
| coverImage | poster URL (existing field reused) |
| + posterPublicId | Cloudinary public id, used to delete |
| capacity, confirmedCount, waitlistEnabled, registrationDeadline | unchanged and honoured |
- Indexes: existing `slug` unique; **+ `{status:1, startsAt:1}`** for the upcoming query.

**Registration** (existing, changes marked)
| Field | Notes |
|---|---|
| event (ref, required), regId (unique), status, attendedAt | unchanged |
| user | **now optional** (legacy logged-in rows) |
| name, email (lowercased) | as today |
| + college, phone, linkedin, qualification, tattooStyle | strings, required for new rows |
| + emailStatus | `sent` \| `failed` \| `skipped` (no SMTP) \| `pending` |
- Indexes: **+ unique `{event:1, email:1}`**; existing `{event,user}` unique becomes **partial** (`user` exists); keep `{event,status}`; **+ `{event:1, createdAt:-1}`** for the admin table.
- `answers` (Map) stays for legacy rows; new rows leave it empty.

## 5. API / interface contracts
All errors: `{ error: string, issues?: [{path, message}] }` via `handle()`.

**Public**
| Endpoint | Input | Output | Errors |
|---|---|---|---|
| `GET /api/events?when=upcoming` | existing query | `{items,total,page,pages}` | - |
| `POST /api/events/[slug]/register` | `{name, college, email, phone, linkedin, qualification, tattooStyle, website?}` (`website` is the honeypot, must be empty) | 201 `{regId, status: confirmed\|waitlisted, emailStatus}` | 400 invalid; 404 not found/unpublished; 409 duplicate / closed / full; 429 rate limit |

**Admin** (all need a session; permission in brackets)
| Endpoint | Input | Output | Errors |
|---|---|---|---|
| `POST /api/admin/uploads/sign` [events:write] | `{}` | `{cloudName, apiKey, timestamp, folder, allowedFormats, signature}` | 401, 403, 503 Cloudinary not configured |
| `GET /api/admin/events?page=` [events:write] | - | `{items(with registrationCount), total, page, pages}` | 401, 403 |
| `POST /api/admin/events` [events:write] | `{title, type, startsAtIst, mode, venue?, description, posterUrl, posterPublicId, status, capacity?}` | 201 event | 400 (bad IST string, bad poster URL), 401, 403 |
| `PATCH /api/admin/events/[id]` [events:write] | partial of the above | event | 400, 404 |
| `DELETE /api/admin/events/[id]` [events:write] | - | `{ok:true, deletedRegistrations}` | 404 |
| `GET /api/admin/events/[id]/registrations?page=` [registrations:read] | - | `{event:{title,startsAt}, items, total, page, pages}` (50 per page) | 404 |

Service signatures (TS):
```ts
interface Mailer { send(m: { to: string; subject: string; text: string; html: string }): Promise<void> }
interface ImageStore { destroy(publicId: string): Promise<void> }
registerAndNotify(slug: string, input: RegistrationInput, mailer: Mailer): Promise<{ reg: RegistrationDoc; emailStatus: EmailStatus }>
buildConfirmationEmail(ev: EventLike, reg: RegistrationLike): { subject: string; text: string; html: string }
signUpload(now: Date): SignedUpload            // lib/cloudinary.ts
isOwnedPosterUrl(url: string, publicId: string): boolean
```

## 6. Key flows
**A. Admin creates an item**
1. Admin opens `/admin/events/new` (layout guard: no session -> `/login`; no permission -> 403 page).
2. Picks a poster: client calls `POST /api/admin/uploads/sign`, uploads the file straight to Cloudinary, receives `secure_url` + `public_id`. Client checks size (5 MB) and type first.
3. Submits the form: server validates with zod, converts `startsAtIst` with `istInputToUtc` (RangeError -> 400), checks the poster URL belongs to our cloud and folder, builds a unique slug, derives `category`, saves, writes an `ActivityLog` row.
4. Error paths: upload fails -> inline error, nothing is saved; Cloudinary unset -> 503 with "Image hosting is not configured".

**B. Visitor registers**
1. Home or `/events` shows published items with `startsAt >= now`; Register opens the modal for that slug.
2. Submit -> `POST .../register`: rate limit, honeypot (if filled, return a fake 201 and save nothing), zod validation.
3. `registerForEvent`: load event (404 if missing or unpublished), `assertOpen` (409 closed), atomic seat claim or waitlist (existing logic), insert with `emailStatus: pending`.
4. Duplicate (unique index `E11000` on event+email) -> 409 and the seat counter is rolled back (existing pattern).
5. Modal shows the success state with the reg id; field errors show inline on 400.

**C. Confirmation email (inside B, after the save)**
1. `buildConfirmationEmail` (escapes all user text, strips CR/LF from the subject).
2. `mailer.send` with 10-15 s SMTP timeouts. Success -> `emailStatus: sent`.
3. Any throw -> `console.error("registration email failed", {regId, err.message})` (no password, no body), `emailStatus: failed`. The response is still 201.
4. No `SMTP_HOST` -> log "would send to <domain>" and set `skipped`.

**D. Admin views registrations**
1. `/admin/events/[id]/registrations` (needs `registrations:read`) -> `GET` API, newest first, 50 per page, with the `emailStatus` column so the client can see failed mails.

**E. Admin deletes an item**
1. Confirm dialog shows the registration count. `DELETE` removes registrations, then the event, then calls `ImageStore.destroy` (failure only logged). Order avoids orphan registrations.

## 7. Cross-cutting
- **Authentication/authorisation:** existing session cookie. `admin/layout.tsx` calls `getUser()` and `can()`; every admin API calls `requirePermission`. The layout is UX only, the API check is the real gate. Mutating admin routes require `Content-Type: application/json`, and the cookie is `SameSite=Lax`, which blocks cross-site POSTs.
- **Validation:** zod in `lib/schemas.ts`, trimmed and length-limited (NFR-4); email lowercased; phone normalised to digits and an optional leading `+`.
- **Errors:** `HttpError` for expected failures; unexpected ones return 500 with a generic message. Mail and Cloudinary-delete failures never fail the request.
- **Logging:** `console.error` with ids only; never log SMTP/Cloudinary secrets, email bodies or phone numbers.
- **Configuration:** only existing variables (`SMTP_*`, `MAIL_FROM`, `CLOUDINARY_*`, `APP_URL`, `MONGODB_URI`, `AUTH_SECRET`). No new ones. No secret is ever sent to the browser except the public `cloudName`, `apiKey` and a short-lived signature.
- **Security:** parameterised Mongoose queries; HTML escaping in emails and React; poster URL pinned to `https://res.cloudinary.com/<cloud>/image/upload/...` and the `devpluscode/events/` public-id prefix (stops hot-linking arbitrary images); `next.config.ts` already allows that host for `next/image`; honeypot + per-IP rate limit; admins only see PII.
- **Animation/accessibility:** reduced-motion handled in one place (`globals.css`, extended to view-transition pseudo-elements). `Reveal` already skips under reduced motion.

## 8. Testing strategy
Run: `npm test` (vitest), `npm run typecheck`, `npm run lint`, `npm run build`.
| Level | What |
|---|---|
| Unit (fast, no DB) | `schemas` (valid, empty, too long, bad phone/email); `confirmationEmail` (contains event name, IST date, all details; escapes `<script>`; strips newlines); `cloudinary.signUpload` (known-answer SHA-1) and `isOwnedPosterUrl` (wrong host, wrong cloud, wrong folder); IST (existing); event `type -> category`; honeypot |
| Integration (mongodb-memory-server) | `registerForEvent` with no user; second different email on the same event works (regression for the old `{event,user}` null collision); duplicate email 409 and counter rolled back; past/unpublished/missing event; capacity + waitlist still pass; `registerAndNotify` with a throwing fake Mailer saves the row, sets `failed`, returns success; with a working fake, mail has the right recipient and content; admin create/update/delete with a fake `ImageStore` (delete cascades, destroy failure tolerated); upcoming query excludes past and drafts |
| Route level (vi.mock `@/lib/auth`) | admin routes: 401 no session, 403 member, 200 with permission; registrations route needs `registrations:read` |
| E2E | none automated (no browser available) |
| Never | real SMTP, real Cloudinary, production DB. Tests use fakes and the in-memory DB. |

**Unverified until a human checks** (list in README): modal and card look at 360px and 1280px; hover, reveal and page-transition feel; reduced-motion in the OS setting; a real email arrives with correct formatting and is not in spam; a real upload to Cloudinary and the poster rendering; poster crop on cards.

## 9. ADRs
| # | Decision | Alternatives | Why | Consequence |
|---|---|---|---|---|
| 1 | Extend the existing monolith | New service, separate admin app | Smallest change, same auth | Admin UI shares the site's bundle (lazy per route). |
| 2 | Browser uploads straight to Cloudinary with a server-signed request | Server proxy upload; `cloudinary` SDK; unsigned preset | No body limit, no dependency, secret stays server-side; unsigned presets can be abused | Client must send back `url` + `public_id`; server re-validates them. File size is enforced only client-side and by the Cloudinary plan. |
| 3 | Public registration keyed by email; replace the logged-in flow | Keep both flows; require signup | Brief says no login. Two flows double the rules and tests | Old cancel endpoint and `RegisterPanel` are removed; legacy rows stay valid. |
| 4 | Index change: unique `{event,email}`, partial `{event,user}`; migrate with `syncIndexes` script | New collection; sparse index | Old non-partial index would reject the 2nd public sign-up (user = null) | **Must run `npm run migrate:indexes` once on each real DB** before deploy. Tests do it automatically. |
| 5 | Hard delete event + registrations | Soft delete (archive) | Brief says Delete; simpler queries | Data loss is irreversible; confirm dialog shows the count. Archive is a later option via the existing `archived` status. |
| 6 | Send mail inline after save, with timeouts; store `emailStatus` | Job queue; fire-and-forget without status | A queue is overkill at this volume; status makes failures visible | A slow SMTP adds up to ~15 s to the request in the worst case. Move to a queue only if volume demands. |
| 7 | Native `<dialog>` + CSS | Radix/Headless UI; framer-motion | No dependency, built-in focus trap | `@starting-style` animates in modern browsers; older ones show it without animation. |
| 8 | React `<ViewTransition>` for page transitions | framer-motion `AnimatePresence`; none | Works with no config in this Next; exit animation in App Router with framer is unreliable | Browsers without support simply navigate without animation. |
| 9 | Add `type`, derive `category` | Replace `category`; expose both in the admin form | Brief only has two types; SEO and filters use `category` | Two fields describe similar things; documented here. |
| 10 | Move create to `POST /api/admin/events`, keep `/api/events` public GET only | Keep POST in public file | Clear public/admin split | Existing callers of `POST /api/events` (none in the UI) break; tests updated. |

## 10. Cost and simplicity
- **Effort:** about 10 build tasks (section 12), several of which can be split further.
- **Running cost:** 0 extra. Cloudinary free tier, existing SMTP and MongoDB. A free SMTP such as Gmail caps near 500 mails/day, which is enough for the stated scale.
- **Rejected / could switch to:** Cloudinary SDK (extra dependency), a mail API like Resend/SES (extra account), a job queue, Radix, framer-motion transitions, unsigned upload presets.
- **Cut to stay small:** CSV export, cancel/edit registration, resend email, CAPTCHA, image cropping, agenda/FAQ editors, a dashboard, role UI, `.ics` attachments, deep link `?register=1`.

## 11. Risks and open questions
| Risk | Mitigation |
|---|---|
| Old unique index breaks 2nd public registration in production | ADR-4 script + runbook step + regression test. If skipped the API returns 409/500 on the second sign-up, so check this first on deploy. |
| SMTP not configured or blocked in production | Registration still saves; `emailStatus` shows `failed`/`skipped`; runbook says how to check. |
| Mails land in spam (SPF/DKIM on the client domain) | Cannot be solved in code; listed for the client to verify with a live test. |
| Spam sign-ups | Honeypot + per-IP rate limit (in-memory per instance, as today); add CAPTCHA later if abused. |
| `ViewTransition` / `@starting-style` unsupported or glitchy | Both degrade to no animation. Visual check is on the client's list. |
| "Tattoo style" field looks odd | Built as specified (A4). Easy to remove. |
| Brief says Cloudinary/SMTP "exist" but only env readers exist | Built on those env vars (A1). The client must set the real values. |
| Cloudinary file-size limit is client-side only | Plan limits apply; acceptable for admin-only uploads. |
| Admin forgets the poster for a published item | Server rejects it (FR-3). |

Open questions (decided, not asked): admin roles (A2), type vs category (A5), delete behaviour (A12).

## 12. Build order
1. **Models and schemas**: Event/Registration changes, `lib/schemas.ts`, `migrate:indexes` script, index regression test.
2. **Ports and Cloudinary**: `services/ports.ts`, `lib/cloudinary.ts` (sign, owned-URL check, destroy), unit tests, `POST /api/admin/uploads/sign`.
3. **Mail**: `lib/mailer.ts`, `services/confirmationEmail.ts`, unit tests.
4. **Registration service**: refactor `registerForEvent`, add `registerAndNotify` and `listRegistrations`; integration tests.
5. **Public register route**: replace the old route, remove DELETE, honeypot, rate limit, route test.
6. **Event service and admin APIs**: `services/events.ts`, `/api/admin/events*`, registrations API, remove POST from `/api/events`; integration + route tests.
7. **Admin UI**: `admin/layout.tsx` guard, list page, `EventForm` + `PosterUploader`, delete button, registrations page.
8. **Public UI**: `EventCard` (poster, description, Register), `RegisterModal`, `UpcomingEvents`, wire into home and `/events`, past-event handling, remove `RegisterPanel`.
9. **Animation**: card hover/focus CSS, Reveal on cards, dialog transitions, `<ViewTransition>` + reduced-motion CSS.
10. **Docs and checks**: README (setup, tests, unverified checklist), `docs/RUNBOOK.md` (migrate indexes, env vars, mail troubleshooting), lint, typecheck, test, build.
