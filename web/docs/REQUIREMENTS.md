# Requirements: Events, Registrations, Admin panel

## Goal and users
- Extend the existing Dev+ Code site (Next.js 16 App Router, TypeScript, Tailwind v4, MongoDB/Mongoose, JWT-cookie auth with RBAC). Do not rebuild it.
- **Admin** (existing roles with `events:write` / `registrations:read`) manages events and workshops and reads registrations.
- **Visitor** (no login) sees upcoming events, registers via a form and gets a confirmation email.
- Already in the repo and reused: `/login`, `requirePermission`, `Event` / `Registration` models, `lib/ist.ts`, `smtpEnv()`, `cloudinaryEnv()`, `nodemailer`, Reveal/Magnetic/Tilt animation helpers.

## Functional requirements
**Admin panel (feature 1)**
- FR-1: Every `/admin/**` page and `/api/admin/**` route rejects users who are not logged in (401 / redirect to `/login`) or lack the needed permission (403).
- FR-2: Admin can create an item with: title, type (`event` | `workshop`), date and time entered as IST, mode (`online` | `offline` | `hybrid`), venue (required unless mode is `online`), description, poster image.
- FR-3: The poster is uploaded to Cloudinary and only its `https://res.cloudinary.com/<cloud>/...` URL and public id are stored. Create/edit is rejected without a poster URL on a published item.
- FR-4: Admin can list all items (any status, past and upcoming), edit every field including replacing the poster, and delete an item after a confirmation that shows its registration count.
- FR-5: Deleting an item deletes its registrations and (best effort) its Cloudinary image. A Cloudinary failure is logged and does not block the delete.
- FR-6: Each item has a `published` toggle. New items default to published so they appear without an extra step.

**Public site (feature 2)**
- FR-7: The home "Upcoming events" section and `/events` list every published item with `startsAt >= now`, soonest first, each showing poster, title, type, IST date/time, description excerpt and a Register button.
- FR-8: Items with `startsAt < now` never appear in "Upcoming". They stay reachable at `/events?when=completed` and by direct URL, marked "Past event", with no Register button.
- FR-9: Empty state: a friendly message when no upcoming item exists.

**Registration (feature 3)**
- FR-10: The Register button opens a modal form linked to that event. No login is needed.
- FR-11: Fields, all required: name, college name, email, phone, LinkedIn ID, qualification, tattoo style.
- FR-12: Server validates every field (see NFR-4). Invalid input returns 400 with per-field messages, shown inline in the modal.
- FR-13: Registrations are stored per event. One registration per (event, email), case-insensitive. A repeat returns 409 "already registered" and sends no second email.
- FR-14: Registration to a past, unpublished or missing event returns 404 / 409 and saves nothing. Existing rules stay: capacity, waitlist and registration deadline.
- FR-15: Admin can open `/admin/events/[id]/registrations` and see a paginated table of that event's registrations with all form fields, status and time (IST).

**Confirmation email (feature 4)**
- FR-16: After the registration is saved, send an email to the registrant via the existing SMTP settings. It contains the event title, event date/time (IST), venue/mode and all the submitted details.
- FR-17: If sending fails or times out, the registration stays saved, the API still returns success, and the error is logged (without the SMTP password or the full message body).
- FR-18: If `SMTP_HOST` is unset the email is logged instead of sent (existing `.env.example` behaviour). Tests never send real email.

**Animations (feature 5)**
- FR-19: Scroll-reveal for section headings and event cards (existing `Reveal`, staggered).
- FR-20: Hover/focus effects on cards and buttons (transform/opacity/shadow only).
- FR-21: The registration modal opens and closes with a fade and scale transition and traps focus. Escape and a backdrop click close it.
- FR-22: Page transitions on navigation (a short crossfade).
- FR-23: With `prefers-reduced-motion: reduce` all of the above are disabled and content is shown at once.

## Non-functional requirements
- NFR-1 Security: admin routes check permission server-side on every call. No secrets in code or logs. Cloudinary upload signatures are made server-side only. Poster URLs are validated against the configured cloud name. All user text is escaped in HTML and in the email.
- NFR-2 Abuse: public registration is rate limited per IP (existing `rateLimit`) and uses a hidden honeypot field. No CAPTCHA in v1.
- NFR-3 Performance: public pages add no new client libraries. Posters use `next/image` with Cloudinary (`f_auto,q_auto`) and explicit sizes. Animations use only `transform` and `opacity`. Event list queries use the `startsAt` index and are capped at 50.
- NFR-4 Validation limits: name 2-100, college 2-150, email valid and at most 254, phone 7-15 digits (optional leading `+`, spaces/dashes allowed), LinkedIn 3-200 (profile URL or handle), qualification 2-100, tattoo style 2-100. Poster at most 5 MB, formats jpg/png/webp.
- NFR-5 Time: all admin input and every displayed or emailed date uses IST (`Asia/Kolkata`) through `lib/ist.ts`. Stored as UTC.
- NFR-6 Responsive and accessible: layouts work at 360px and 1280px. Modal is a native `<dialog>` with labels, `aria-live` errors and a visible focus ring. Images have alt text (the title).
- NFR-7 Availability and retention: single deploy on the current host and MongoDB. Registrations are kept until the admin deletes the event. Personal data (name, phone, email) is shown only to authorised admins.
- NFR-8 Quality gate: `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass.

## Assumptions
- A1: The brief says the site "already has" Cloudinary and SMTP. The repo only has env readers (`cloudinaryEnv()`, `smtpEnv()`, `.env.example`) and the `nodemailer` dependency. No upload or send code and no admin UI exist, so they are built here on those env vars.
- A2: "Admin" means any user whose role grants `events:write` (workshop_manager, event_manager, admin, super_admin). Registrations need `registrations:read`. No new roles.
- A3: The existing logged-in registration (`POST /api/events/[slug]/register`, `RegisterPanel`) conflicts with the brief (public, new fields). It is replaced, not run alongside. User cancellation and its endpoint are removed because there are no accounts on the public path. Checking in by `regId` stays.
- A4: "Tattoo style" is a required free-text field, exactly as written. It looks unusual for a tech community. It is a one-line change to remove or make optional.
- A5: "Type" (`event` | `workshop`) is a new field. The existing `category` is derived from it (`workshop` -> `workshop`, `event` -> `technology`) so current filters and SEO keep working.
- A6: One date-time per item (start). `endsAt` and `registrationDeadline` are optional. The deadline is not shown in the admin form in v1 (the existing model field is still honoured if set).
- A7: "Upcoming" means `startsAt >= now` at request time. Pages are `force-dynamic` as today.
- A8: Existing rows in `registrations` (logged-in) keep working. The unique index changes from (event, user) to (event, email) plus a partial (event, user), see ARCHITECTURE ADR-4.
- A9: Confirmation email is plain text plus simple HTML, sent from `MAIL_FROM`. No QR code or ticket in the email.
- A10: A waitlisted registrant gets the same email with the status line "Waitlisted".
- A11: The Cloudinary folder is `devpluscode/events`.
- A12: Admin delete is a hard delete (data is gone). The confirmation dialog is the only safeguard.
- A13: Visual, motion, email-deliverability and live Cloudinary behaviour cannot be verified by automated tests; they are listed in `README.md` under "Unverified until a human checks".
- A14: `npm run migrate:indexes` is run manually once per database before deploy rather than automatically at app start, to avoid index changes racing across instances.

## Out of scope
- Event categories beyond type, agenda/FAQ/custom-field editors in the admin form (existing fields stay untouched).
- CSV export, registration edit/cancel/resend-email, check-in UI, reminder emails, payment.
- Email verification of the registrant, CAPTCHA, multi-image galleries, image cropping.
- Admin dashboard redesign, role management UI, i18n.

## MVP vs later
| MVP (this build) | Later |
|---|---|
| Admin CRUD with Cloudinary poster, IST input | CSV export of registrations |
| Public upcoming list with Register modal | Admin resend / cancel registration |
| Public registration, duplicate check, saved per event | CAPTCHA / email double opt-in |
| Admin registrations table per event | Reminder emails, calendar (.ics) attachment |
| Confirmation email, failure-tolerant | Email queue with retries |
| Reveal, hover, modal and page transitions, reduced motion | Richer shared-element transitions |
