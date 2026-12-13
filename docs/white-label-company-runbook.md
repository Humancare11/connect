# White label company dashboard: runbook and go-live checklist

For the people who run Humancare Connect (Super Admin). Customer-facing description: `white-label-partner-guide.md` section 12. Design: `white-label-structure.md` section 10.

## Create a login for a person at a company
1. Super Admin > **White Label** > open the company.
2. In **Dashboard users**, enter the person's name and work email, then **Add user and send invite**.
3. The page says whether the email was sent. They get a link (valid 48 hours, one use) to choose a password, then sign in at `/white-label-company/login`.
4. If the page says the email **could not be sent**, fix the email settings, then use **Resend invite** (a new link replaces the old one).
- Up to 10 users per company. An email address can belong to one dashboard login only.
- Links are never shown on screen. They are only emailed.

## Reset a password
- The person can use **Forgot your password?** on the sign-in page.
- Or Super Admin: **Send reset link** on their row. They are signed out everywhere and emailed a one-hour link. Nobody sets a password on their behalf.

## Disable or enable a user
- **Disable** signs them out at once and blocks sign-in. **Enable** brings them back (they keep their password; an invited person stays invited).
- A person who locked themselves out (5 wrong passwords) is unlocked after 15 minutes, or by **Disable** then **Enable**.
- There is no delete, so the audit trail stays. To stop a whole company, disable the company: every dashboard session ends.

## Move the old "test" login
The old partner login of a white label company no longer works (the partner portal refuses white label companies). To give that person a dashboard login:
1. `cd backend && node scripts/migrateWhiteLabelPartnerLogins.js` (dry run: prints database and host, lists what it would create, writes nothing; refuses production).
2. Review the list. Then, only when you are happy, run it with `--apply`. It creates invited users with no password and never touches the old account.
3. In Super Admin, press **Resend invite** for each.

## Things to know
- Sessions end after 30 minutes idle or 8 hours. Five wrong passwords lock for 15 minutes.
- Audit rows (sign-ins, failures, locks, password resets, invites, case views, user changes) are kept one year in `whitelabelcompanyaudits`. They hold ids and event names only.
- Before staging only: if no email is configured and `NODE_ENV` is not `production`, the set-password link is printed in the server console. This never happens in production.

## Go-live checklist (staging first, then production)
- [ ] **`WL_COMPANY_JWT_SECRET` is set on staging and on production before the deploy.** At least 32 characters, different from `JWT_SECRET` (for example `openssl rand -base64 64`). Use a different value on each environment. Without it production refuses to start.
- [ ] Do not reuse `JWT_SECRET`. Do not put the value in the repository, the frontend, logs or chat.
- [ ] Email works on the environment (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_USER`), and `FRONTEND_URL` is the site people will open (the invite link is built from it).
- [ ] `NODE_ENV=production` on production (cookies are Secure and SameSite=None only then; the console fallback is off).
- [ ] The site and API are served over HTTPS and the frontend origin is in the allowed origins.
- [ ] `render.yaml` includes the `/white-label-company` rewrites (already in the repo) so the pages load on refresh.
- [ ] Run `node scripts/classifyPartners.js` (dry run) first if the companies were created before `kind` existed; review before any `--apply`.
- [ ] Add one test user on staging, use the emailed link, sign in, open a case, sign out.
- [ ] Check by hand: a second company's user cannot see the first company's cases; a disabled user is signed out at once; the old partner login of a white label company is refused.
- [ ] Deploy backend and frontend together (the pages need the routes).
- [ ] After the deploy: create the first real users from Super Admin and confirm the invite email arrives.
