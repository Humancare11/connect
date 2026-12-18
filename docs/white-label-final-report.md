# White label: final report

Branch `white-lable` (local only: not pushed, not merged). Base: `4e90f5b3` (merge base with `origin/uat`).
Plan: `docs/white-label-structure.md` (with the Q1-Q14 answers). Partner integration guide:
`docs/white-label-partner-guide.md`. Iframe plan: `docs/white-label-iframe-plan.md`.

## 1. What was built, per phase

| Phase | What |
| --- | --- |
| 1. Backend foundation | `Partner.whiteLabel` settings (read through `services/whiteLabel/partnerConfig.js`), RS256 partner tokens with per-partner keys and one-time `jti`, Super Admin White Label tab (settings, keys, test key and test link for staging), session guard `blockWhiteLabelSessions` mounted on all of `/api`. |
| 1 fix | Sessions scoped to the white label user, policy re-checked on refresh, NAT64 blocked in safeHttp. |
| 2. Page shell | `/white-label/:slug` sign-in from `#token=`, refresh token in sessionStorage and rotated on use, host bridge (React Native, Flutter, iframe), error screens, partner guide. |
| UI redesign | The white label pages look like the web patient dashboard (Dashboard, Appointments, My Records, Visit Notes), reusing its CSS. |
| 3. Booking | Covered booking (₹0, no payment code): Appointment + linked PartnerCase in one transaction, request slots per partner window, struck-through price, consents, booking tracker, bell, admin "Covered" row, specialty chosen by the admin on assign, PartnerCase status kept in step with the appointment. |
| 4.1 Video call | The normal `VideoCall.jsx` with `exitMode="white-label"`: white label token for the API and socket, Join only on confirmed bookings, exits back to the white label pages, token refresh never drops the call. |
| A. Notifications (Q10) | Patient emails and pushes for white label patients are dropped unless the partner's switch is on (default off), at the lowest send points (`sendEmail`, `pushNotifications`); the real address is used only when on. Admin/doctor messages and the in-app bell unchanged. Card avatar placeholder; "Partner Cases" title. |
| 4.2 Records | My Records and Visit Notes reuse the normal patient pages and endpoints with the white label session; PDFs from the same slips. Files from the booking and the call chat, opened through 5-minute signed links after an ownership check. Dashboard records and activity use real data. "Documents ready" bell item. Consultation type (Q7): video, house call (address, prefilled from an optional `address` token claim), clinic (ClinicListing in the patient's city); stored on the appointment and the case, shown on cards and admin screens. Call page reload resumes the session (checked in a browser). |
| 5. Webhooks | Signed (HMAC-SHA256 over `timestamp.body`) webhooks for 7 events, durable MongoDB queue, retries 1m/5m/30m/2h/12h then failed, Super Admin URL/events/secret (shown once, rotate) and delivery log with Resend. No health data in payloads. |
| 6. Security sweep | Upload scope for white label sessions, uploader check on call files before signing, `wl` claim required by the white label gate, per-patient read and file-link rate limits, safeHttp refuses private IP literals. Iframe plan and this report. |

## 2. Commits (oldest first)

| Commit | Message |
| --- | --- |
| `89818cd9` | feat(white-label): phase 1 - backend foundation and Super Admin White Label tab |
| `1e681917` | fix(white-label): scope sessions, re-check policy on refresh, block NAT64 |
| `13572d83` | White label Phase 2: page shell, sign-in, Home, Account, error screens, partner guide |
| `046215ae` | White label Phase 2 UI fixes: bell, hero chevron, bold headings, 12-hour times, shorter wide hero |
| `6ef37cf4` | White label UI: patient dashboard look (Dashboard, Appointments, My Records, Visit Notes) |
| `70a03617` | White label: page background covers the full page height |
| `bfa510bb` | White label Phase 3: covered booking (no payment), admin assign with specialty, bell |
| `fc8cadf9` | White label Phase 4.1: join the normal video call from the white label pages |
| `0495189f` | White label Part A: patient email/push switch (Q10), card avatar, Partner Cases title |
| `d6c2ba8c` | White label Phase 4.2: records, visit notes, uploaded files, documents ready, house call / clinic |
| `c165c5a7` | White label Phase 5: signed webhooks to the partner with a durable retry queue |
| (this commit) | White label Phase 6: security sweep, iframe plan, final report |

## 3. Routes added

### Patient: `/api/white-label` (`routes/whiteLabel.js`)

| Method and path | Auth | Purpose |
| --- | --- | --- |
| `GET /partners/:slug/public` | none, per-address limit | Branding for the sign-in and error screens |
| `POST /session` | partner token in body, per-address limit | Sign in (one-time `jti`), returns access + refresh token in JSON |
| `POST /session/refresh` | refresh token in body, per-address limit | Rotate the refresh token (reuse revokes the session) |
| `POST /session/logout` | refresh token in body | End the session |
| `GET /me` | white label session | Patient, partner, policy |
| `GET /appointments/upcoming` | white label session | Open requests for Home |
| `GET /booking/options` | white label session | Price, limits, consultation types |
| `GET /slots` | white label session | Request slots for a day |
| `GET /clinics` | white label session | Clinics in a city (name, city, address only) |
| `POST /appointments` | white label session, 10/h per patient | Covered booking request |
| `GET /appointments` | white label session | All bookings with counts |
| `GET /documents/uploads` | white label session | Files from own bookings and calls |
| `GET /documents/uploads/:appointmentId/:fileId/url` | white label session, 30/min per patient | 5-minute signed link after ownership + uploader check |
| `GET /notifications` | white label session | The bell |
| `POST /notifications/read` | white label session | Mark all read |

Every signed-in route: `verifyUserToken` → `whiteLabelOnly` (needs the `wl` claim, a partner user, partner open) →
300 requests/min per patient. Every query is filtered by the patient (and the partner where the data has one).

### Super Admin: `/api/superadmin/white-label` (`routes/superadminWhiteLabel.js`, Super Admin only)

`GET /options`, `GET /partners/:id`, `PUT /partners/:id` (settings incl. `webhook { url, events }`),
`POST /partners/:id/keys`, `POST /partners/:id/keys/:kid/retire`, `POST /partners/:id/test-keypair`,
`POST /partners/:id/test-link`, `POST /partners/:id/webhook/rotate-secret`,
`GET /partners/:id/webhook/deliveries`, `POST /partners/:id/webhook/deliveries/:deliveryId/resend`.

### Frontend routes

`/white-label/:slug` (Dashboard), `/appointments`, `/book`, `/records`, `/visit-notes`, `/visit-notes/:reportId`,
`/call/:appointmentId` (full screen, no layout).

## 4. Guard (`middleware/blockWhiteLabelSessions.js`)

A white label access token is refused (403 `not_available_in_white_label`) on: payments (`/api/payments` writes,
`/api/razorpay`, `/api/paypal`), paid bookings (`POST /api/appointments`, `POST /api/category-consultation`), profile
and password routes, account deletion, Google sign-in, and support ticket writes. A drift test
(`tests/whiteLabelScope.test.js`) fails if a new state-changing route in the guarded routers is neither blocked nor
reviewed.

Normal routes the white label pages use, each checked by a test to stay open (`CALL_ROUTES`, `RECORD_ROUTES`):

| Route | Used for |
| --- | --- |
| `GET /api/appointments/patient/:id` | The appointment being joined (own only) |
| `GET /api/rtc/ice-servers` | TURN credentials |
| `POST /api/upload/presign`, `POST /api/upload` | Booking reports (`purpose: "wl-booking-report"`) and call files (`appointmentId` of an own confirmed appointment) only; anything else 403 `upload_not_allowed` |
| `GET /api/medical/my-prescriptions`, `/my-certificates`, `/my-reports`, `/my-reports/:id/download`, `/my-prescriptions/:id/signature`, `/my-certificates/:id/signature` | My Records (own only) |
| `GET /api/consultation-reports/mine`, `/mine/:id`, `/mine/:id/signature` | Visit Notes (own, signed only) |
| Socket.IO with the white label token | Call room of the own confirmed appointment only |

## 5. Settings each partner needs (Super Admin, Partner Companies, White Label)

| Setting | Needed for | Default |
| --- | --- | --- |
| Enabled + status (draft → test → live) | Anything to work; live needs an active key | off, draft |
| Signing public key(s) (`kid`, PEM) | Partner tokens | none |
| Eligibility: `token` or `verifyUrl` (+ URL) | Policy check | token |
| Services: video / house call / clinic | Consultation types offered | **all three** (Phase 1 default: untick house call and clinic for partners that do not offer them) |
| Specialties | Admin assign list | GP, Pediatrics, Dermatology |
| Booking window, slot length, max per slot | Slots | 08:00-22:00, 30 min, 3 |
| Price display (amount, currency) | Struck-through fee | general category price, INR |
| Notifications: patient email, patient push (Q10) | Humancare emails/pushes to their customers | both off |
| Shared documents | Which types `documents.ready` may name | none |
| Webhook URL, events, secret | Webhooks | none (nothing sent without URL + secret + event) |
| Allowed origins | Iframe launch only | none |
| Theme colour, logo key | Branding | Humancare blue |
| Invoice details | Monthly invoice | empty |

## 6. Decisions taken without asking (safest option, noted)

1. **Notifications (Part A):** gated at `sendEmail`/`pushNotifications` by the internal login address, so every
   current and future sender is covered; the real address is used only when the partner's switch is on.
2. **Records:** reuse the normal patient GET endpoints and pages (already owner-scoped) with the white label token,
   instead of new copies; normal pages unchanged when no role is passed.
3. **Uploaded files:** a new white label endpoint lists booking reports and call-chat files of the patient's own
   covered bookings; links are 300-second signed URLs; call files are signed only if the storage metadata says the
   patient or that appointment's doctor uploaded them (a chat message names its file itself).
4. **Medical reports without an appointment** (admin-issued) put their "Documents ready" item on the patient's
   latest covered booking.
5. **Consultation types:** video is always offered; house call and clinic only when in the partner's `services`.
   The Phase 1 default (all three enabled) was kept because the structure doc defines it; review per partner.
6. **Clinics:** `ClinicListing` rows in the patient's city (case-insensitive, exact), any status except `closed`;
   only name, city and address are shown (contact person, email and phone stay internal). The patient may type
   another city. Listings are doctor-submitted, not verified clinics.
7. **House call address prefill:** a new optional `address` token claim (300 characters), stored on the user only
   for prefill, documented in the partner guide.
8. **House call / clinic confirmation** uses the existing admin assign and doctor confirm flow; Join is shown only
   for video.
9. **Call reload:** already handled by the sessionStorage refresh token and the persisted call role; verified in a
   browser, no code change.
10. **Webhook events** follow the latest list (`booking.created`, `appointment.*`, `documents.ready`), not the older
    names in the structure doc (`case.created`, `consultation.started`, ...). `consultation.started` is not built.
11. **Webhook payload** is stored on the queue row (it has no health data), so retries send the exact signed body.
12. **`documents.ready`** names only types listed in the partner's "shared documents" (default none), and never a
    download link.
13. **Status in webhooks** is mapped to `requested/assigned/confirmed/completed/cancelled`; internal statuses stay
    internal.
14. **Upload scope:** white label sessions may presign/upload only with `purpose: "wl-booking-report"` (re-checked at
    booking: the uploader must be the patient) or `appointmentId` of their own confirmed appointment.
15. **`whiteLabelOnly`** now also requires the `wl` claim in the token.
16. **Rate limits:** 300 requests/min per patient on all signed-in white label routes; 30/min for file links.
17. **safeHttp:** IP addresses written in the URL are checked too (Node skips the lookup hook for them).

## 7. Known limits

- **Call chat file names (normal app, not changed):** the socket `appointment-message` stores any `fileUrl` a
  participant sends. The white label link route now checks the uploader, but the normal upload-access route
  (`canAccessUpload` in `server.js`) still trusts chat messages. Recommended separately: check the uploader on the
  socket message. Not changed here because it is the shared video-call code.
- Rate-limit counters are in memory per server process (same as the existing limiters).
- No "send test ping" button for webhooks (Resend covers re-delivery).
- Webhook retries run on the API server every minute; several API instances are safe (rows are claimed atomically).
- Clinic list depends on doctor-submitted `ClinicListing` data; there is no verified clinic network yet.
- The iframe launch is planned only (`docs/white-label-iframe-plan.md`).
- English only (Q14).
- Locally the TURN relay answers 401 (local configuration, not investigated); the call page falls back and still opens.

## 8. Go-live checklist

1. Run the overnight list (section 9) on this branch; fix anything red.
2. Review and merge `white-lable` into `uat` (your call; nothing is pushed or merged yet).
3. Staging deploy (UAT): set `WHITE_LABEL_ENV=staging`; check the job log shows no webhook errors; create a test
   partner, test link, run the manual checks (booking, call, records, webhook to a request catcher).
4. Acko keys: receive Acko's public key and `kid`, add it in Super Admin; agree token claims (incl. optional `address`),
   eligibility mode, services, specialties, booking window, notification switches, shared documents, webhook URL;
   make the webhook secret and hand it over securely.
5. WebView test with Acko's app build against UAT: sign-in, reload, booking, upload, call with camera/microphone,
   host bridge messages (`ready`, `auth`, `token_request`, `close`), webhook signature check on their side.
6. Production: deploy, add Acko's production key (test keys are removed when the partner goes live), set status
   live, first real booking watched end to end (admin assign, doctor confirm, call, documents, webhooks, invoice).
7. Later, only if approved: the `wl.humancareconnect.co` iframe subdomain (iframe plan).

## 9. Overnight test list

Run from `D:\Humancare connect\connect-wl` (the `white-lable` worktree) with the backend (`:5000`) and frontend (`:5173`) running for the browser runs.

```bash
# Backend: full unit/API suite, then integration
cd backend && npm test
cd backend && npm run test:integration

# Frontend: all unit tests, full lint, SEO check, production build
cd frontend && node --test "src/**/*.test.mjs"
cd frontend && npm run lint
cd frontend && npm run check:seo
cd frontend && npm run build:local

# All e2e incl. video call (Playwright)
cd e2e && npx playwright test

# White label: patient stays in a REAL two-party video call (a doctor joins from a second browser) for 20 minutes
# while the access token renews. Production access token lifetime is 15 minutes; the call page renews the white label
# session every 4 minutes once a peer is connected ("inCall"), and also on any 401 and before a socket reconnect.
# (The first version of this script never joined a doctor, so the heartbeat never started and it counted 0 renewals.)
# Quick version, 2-minute token lifetime for this test only (start the backend with ACCESS_TOKEN_TTL=2m, never in production):
#   node "D:/Humancare connect/wl-tools/wl-long-call.js" 9     -> PASS 2026-12-11: 3 renewals (200), still in the call
node "D:/Humancare connect/wl-tools/wl-long-call.js" 20
```
