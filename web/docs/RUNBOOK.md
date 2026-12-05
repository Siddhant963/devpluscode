# Runbook

## Deploy checklist
1. Set the environment variables below on the host.
2. **Before deploying a build that includes public registration**, run `npm run migrate:indexes` once against the
   production database (`MONGODB_URI` in `.env.local` or the shell). It drops the old (event, user) unique index and
   creates (event, email) and a partial (event, user). If it reports a duplicate-key error, two rows share an event and
   email: remove or fix one, then rerun. Rerunning is safe.
3. `npm run build`, then `npm start`.
4. Walk through the "Unverified until a human checks" list in `README.md`.

## Environment variables
`MONGODB_URI`, `AUTH_SECRET` (32+ chars), `APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`,
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`,
`SEO_INDEXING`, `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_BING_VERIFICATION`, `NEXT_PUBLIC_GA_ID`,
`NEXT_PUBLIC_GTM_ID`. Descriptions are in `README.md` and `.env.example`. `NEXT_PUBLIC_*` values are baked in at build
time, so rebuild after changing them.

## Checking email status
Each registration stores `emailStatus`: `sent`, `failed` or `skipped` (absent only briefly or on legacy rows).
- Admin: the registrations table of the event has an email status column.
- Database: `db.registrations.find({ emailStatus: { $in: ["failed", "skipped"] } })`.
- `skipped` means `SMTP_HOST` is not set (or the email path was not attempted); set SMTP and the registrant must be
  contacted manually, there is no resend in v1.
- `failed` means SMTP rejected or timed out. The registration itself is still saved; the API still returns 201.

## Mail troubleshooting
1. Search the server logs for `registration email failed` (includes `regId` and a sanitised error, never the password).
2. Common causes: wrong `SMTP_USER`/`SMTP_PASS` (auth error), wrong `SMTP_PORT` (465 = implicit TLS, 587 = STARTTLS),
   `MAIL_FROM` domain not allowed by the provider, provider rate limits.
3. Mail goes to spam: configure SPF, DKIM and DMARC for the `MAIL_FROM` domain at the provider.
4. Fix the setting, redeploy/restart, and test with a new registration. Failed ones are not retried automatically.

## Cloudinary
- Uploads are signed server-side with the three `CLOUDINARY_*` variables; posters go to `devpluscode/events`.
- Deleting or replacing a poster also deletes the old image. If that fails the event change still succeeds and the log
  shows `poster delete failed` with the `publicId`. Remove the orphan manually in the Cloudinary media library
  (it only wastes storage).
- Upload errors in the admin form usually mean wrong credentials/cloud name, a file over 5 MB, or a format other than
  jpg/png/webp.

## Other
- Rate limit: public registration is limited per IP; a 429 is expected for rapid repeats.
- Hard deleting an event deletes its registrations; there is no undo.
