# Known issues and deferred work

## Needs a human (cannot be verified by tests or the build)
See "Unverified until a human checks" in `README.md`: responsive layout, animation feel, reduced-motion behaviour,
real email delivery, real Cloudinary upload and poster crop.

## Deferred
| Item | Why |
|---|---|
| Resend / retry of failed confirmation emails | Out of v1 scope; failed and skipped rows are visible in the admin table and via a DB query (`docs/RUNBOOK.md`). |
| Rate limiter is in-memory (`src/lib/rateLimit.ts`) | Correct for one instance. Use Redis or similar if deployed on several instances, otherwise limits are per instance. |
| Hard delete of an event removes its registrations, no undo | Deliberate simplicity; archive instead of delete if history matters. |
| Workshops, hackathons, gallery, community and blog pages, member dashboard | Not part of the events and registration scope. |
| Email verification and password reset | Not part of the current scope. |
| QR scanner UI for check-in | The check-in API exists; no scanner screen. |
| Real 1200x630 social image, cookie consent for GA4, Search Console / Rich Results checks | Need a design asset, a public URL and owner accounts. |
| Original brand logo file | The supplied asset is used unchanged; a replacement needs the client's file. |

## Operational notes
- `npm run migrate:indexes` must run once per existing database before deploying public registration (`README.md`).
- `npm audit` reports issues only in dev-only test tooling; nothing ships to production.
- Cloudinary poster deletion is best effort; orphaned images only waste storage (`docs/RUNBOOK.md`).
- The end-to-end browser flow against a real MongoDB was not run in this environment; flows are covered by the
  in-memory database integration tests (`tests/integration.test.ts`).

## Generic browser checker cannot serve this app
The team's `check_page.mjs` builds the project and then serves it with `vite preview`. This is a Next.js app
(no Vite), so the checker reports `preview server did not start within 30s`. This is a tooling mismatch, not an
application defect: `npm run build` succeeds and `npm start` serves `/`, `/events`, `/about`, `/contact`, `/login`,
`/api/events` and `/robots.txt` with HTTP 200. Browser checks (overflow, console errors, mobile menu) must be done
manually against `npm run dev` or `npm start` until the checker supports Next.js.
