# White Label: structure plan (Step 0)

Status: APPROVED with answers (section 7) and changes (section 8). Branch: `white-lable` only (the name is spelled exactly like that, by instruction).
Sources read: `white-label-claude-code-prompt.md`, `white-label-prototype.html`, and the existing code (Partner, PartnerCase, Appointment, User models; `verifyToken.js`; `appointmentController.js`; `appointmentRoomAccess.js`; `upload.js`; `partner.js`; `adminPartnerCases.js`; `superadmin.js` partner routes; `api.js`; `socket.js`; `App.jsx`; `VideoCall.jsx`; `render.yaml`; SEO route lists).

Naming: `whiteLabel` in code, `white-label` in URLs, files and folders. The word "embed" is not used anywhere.

---

## 0. Findings that shape the plan

1. **`Partner` already has `slug`, `status`, `billingCurrency`** and a superadmin "Partner Companies" tab. White label is added as one nested `whiteLabel` object on it. No new partner collection. **Update (December 2026):** a Partner now has an immutable `kind`, `"standard"` (Super Admin > Partner Companies) or `"white-label"` (Super Admin > White Label, the only place one is created). Nothing is a white label company unless `isWhiteLabelPartner()` (`services/whiteLabel/partnerConfig.js`) says so: `kind: "white-label"`, or no `kind` at all but a `whiteLabel` object (a partner saved before `kind` existed; `scripts/classifyPartners.js` can write the kind, dry run first). A standard partner is refused for tokens, the public page, sessions, bookings, webhooks and patient notifications even if `whiteLabel.enabled` is forced on.
2. **Doctor confirm and the video room already work for a booking with no payment.** I grepped every `paymentStatus` use. `confirmAppointment` and `appointmentRoomAccess.js` only check `status`, not payment. The only payment checks are in booking creation and in reporting (`paid` flags in admin lists, entries list, country-change log). So the "unpaid blocker" risk is smaller than the prompt feared, but I will re-check reminders and cleanup jobs in Phase 3 and write a test per place.
3. **`confirmAppointment` needs `appointment.doctorId`** (it calls `.toString()` on it). A white label booking has no doctor until admin assigns one, which is the existing assign flow (`POST /api/admin/bookings/:id/assign-doctor`). Phase 3 will verify that flow works on a `pending` appointment with `doctorId: null`.
4. **The one-time `jti` conflicts with "re-call the session endpoint instead of refresh".** Access tokens last 15 minutes and a partner JWT can be used once, so the page cannot silently re-mint a session from the same JWT. See question Q1.
5. **`VideoCall.jsx` is 7,300 lines** and hard-codes its exits (`/user/dashboard`, `/user/my-records`, `resolveHomePath()`) and its sign-in role. It cannot be wrapped as is. Plan: add one small additive prop/context (`exitMode="whiteLabel"`) that changes only where "leave/close" goes. See section 4 and question Q5.
6. **Sockets already accept a Bearer token in the handshake** (`server.js` `io.use`), so an in-memory white label token works for the call with no cookies.
7. **`render.yaml` has no catch-all rewrite.** Every app-only route needs an explicit `/200.html` rewrite and a no-index entry in `src/seo/routes.js` (`check:seo` enforces the pair). `/white-label/*` needs both.
8. **CSS check:** `npm run check:css` only guards `backdrop-filter` pairs (not class prefixes). Class prefix `wl-` is a convention; admin screens use `sa-wl__`.

---

## 1. Folder and file tree

### Backend (`backend/`)

```
models/
  WhiteLabelTokenUse.js        One row per used partner-JWT jti; TTL index deletes it after the token's own expiry. Stops token replay.
  WhiteLabelWebhookLog.js      One row per webhook delivery attempt: event, status, response code, next retry time. TTL 90 days.
routes/
  whiteLabel.js                Patient-facing API under /api/white-label (session, bootstrap, appointments, documents, slots, uploads).
  superadminWhiteLabel.js      Superadmin API under /api/superadmin/white-label (edit settings, keys, test link, webhook logs).
middleware/
  whiteLabelAuth.js            whiteLabelOnly: after verifyUserToken, loads the user, requires user.partner, loads the Partner, checks whiteLabel.enabled and status, sets req.whiteLabel = { partner, user }.
  whiteLabelFrameHeaders.js    (Phase 6) Sets frame-ancestors from the partner's allowedOrigins for API-served pages, if we ever need it. Likely unused; only built if you choose the API-served option in Q8.
services/whiteLabel/
  tokenVerifier.js             Verifies the partner JWT: RS256, kid lookup, exp <= 5 min, iss/aud, required claims; claims shape validation. No DB writes.
  sessionService.js            Finds or creates the patient User, consumes the jti, creates a Session, signs the access (+ refresh) token. No cookies.
  eligibilityService.js        Policy check: "trust token" mode reads policy claims; "verify URL" mode calls the partner's URL (https only, timeout, no private IPs).
  bookingService.js            Creates Appointment + PartnerCase together in one transaction. Maps video/house-call/clinic to serviceType.
  serializers.js               Allow-list serializers for appointments, documents and partner branding. Never spreads a document.
  documentsService.js          Collects prescriptions, consultation reports, certificates, medical reports and uploads for one patient, with signed download URLs.
  webhookService.js            Builds the payload, signs it (HMAC-SHA256), POSTs it, writes the log row, schedules retries.
  webhookEvents.js             Single entry point notifyWhiteLabel(event, appointment). No-op unless appointment.billing.type === "partner". Called from existing status-change points.
  keyService.js                Generates/rotates/retires signing keys (kid), and the test keypair for draft/test partners.
  partnerConfig.js             Reads and validates the Partner.whiteLabel object; the one place that knows defaults.
jobs/
  whiteLabelWebhookJob.js      Runs every minute; picks due failed deliveries and retries with backoff (1m, 5m, 30m, 2h, 12h, then dead).
tests/
  whiteLabelToken.test.js      Valid, expired, tampered, wrong kid, reused jti, inactive policy, inactive partner, draft partner on prod.
  whiteLabelSession.test.js    User find-or-create, duplicate email handling, no cookies set, rate limit.
  whiteLabelBooking.test.js    Appointment + PartnerCase created, price 0, billing set, tenant isolation, validation.
  whiteLabelIsolation.test.js  Partner A user cannot read Partner B / other user's appointments or documents. Non-white-label user is refused.
  whiteLabelWebhooks.test.js   Signature, retry, backoff, log, documents filter per partner.
  whiteLabelCovered.test.js    billing.type "partner" is treated as covered at every place that checks payment.
```

### Frontend (`frontend/src/`)

```
pages/whiteLabel/
  WhiteLabelApp.jsx            Route root for /white-label/:partnerSlug/*. Provides context, reads #token, starts session, renders the layout shell and inner routes. No site header/footer/cookie banner/chat/GTM.
  WhiteLabelHome.jsx           Header, "Covered by" strip, hero card, Upcoming, How it works, My Documents tiles.
  WhiteLabelBook.jsx           The 4-step booking flow container (stepper, sticky Continue, summary rail at >= 1000px).
  WhiteLabelSent.jsx           "Booking request sent" + appointment card with tracker.
  WhiteLabelAppointments.jsx   Counts, Pending / Confirmed / Completed tabs, appointment cards.
  WhiteLabelAppointmentDetail.jsx  One appointment: status tracker, visit details (house call / clinic), Join Consultation, documents for it.
  WhiteLabelCall.jsx           Call screen: wraps the existing VideoCall with exitMode="whiteLabel" and the camera/mic-denied message.
  WhiteLabelDocuments.jsx      My Documents list grouped by type.
  WhiteLabelDocumentViewer.jsx One document sheet with Download PDF (prescription, report, certificate, medical report, upload).
  WhiteLabelAccount.jsx        My Documents, My Appointments, My Details (read-only, "Shared by <Partner>"), FAQs.
  WhiteLabelAuthError.jsx      Clear screens for expired / tampered / reused token, inactive policy, partner disabled, no token.
  steps/
    ConsultStep.jsx            Specialty -> concern chips -> consultation type.
    PatientStep.jsx            Myself / someone on my policy + patient fields with read-only rules.
    DetailsStep.jsx            Date, time slot, problem, reports upload, two consent checkboxes.
  components/
    WhiteLabelLayout.jsx       Container-query root. < 720px: app layout (bottom nav). >= 720px: sidebar layout.
    WhiteLabelHeader.jsx       Logo, "Hi, name", location, bell, avatar.
    CoveredStrip.jsx           "Covered by <Partner> · ₹0 · <policy no>" (uses partner theme colour).
    HeroCard.jsx               The Flutter-style gradient hero with calendar + stethoscope illustration.
    HowItWorks.jsx             Book -> Doctor confirms -> Consult.
    DocumentTiles.jsx          The four tiles.
    AppointmentCard.jsx        Card with reason for visit, status chip, tracker, actions.
    StatusTracker.jsx          Request received -> Sent to doctor -> Doctor confirms.
    Stepper.jsx                Consult / Patient / Details / Sent.
    BookingSummary.jsx         Sticky "Your booking" panel (>= 1000px).
    SlotPicker.jsx             Date strip + time slots in patient timezone, full slots disabled.
    ReportUploader.jsx         File picker using the existing presign upload, 10 MB cap.
    BottomNav.jsx / Sidebar.jsx  The two navigation forms.
    ConsentChecks.jsx          The two consent checkboxes with the same text and links as the app form.
context/
  WhiteLabelContext.jsx        Session state: partner branding, user, access token (memory only), status, host bridge handle.
hooks/whiteLabel/
  useWhiteLabelSession.js      Reads #token, calls /session, schedules renewal, exposes state.
  useHostBridge.js             postMessage bridge (ReactNativeWebView, Flutter JavascriptChannel, window.parent).
  useWhiteLabelBooking.js      Booking draft state, validation, submit.
api/
  whiteLabelApi.js             Thin wrappers over api.js for every /api/white-label call.
utils/whiteLabel/
  hostBridge.js                Message names and sender: ready, auth, step, booking_sent, appointment_confirmed, close. Detects host type.
  tokenFromHash.js             Reads the token from location.hash, then removes it from the URL (history.replaceState) so it is not kept in history.
  layoutModes.js               Layout constants (720 / 1000 breakpoints) shared by JS and CSS.
  patientFields.js             Which fields are read-only for "Myself", which are required.
styles/whiteLabel/
  whiteLabel.css               All styles, class prefix wl-, design tokens copied from app_design_system.dart, container queries.
  whiteLabelFonts.css          Plus Jakarta Sans / Inter / IBM Plex Mono declarations (only if not already loaded by fonts.css).
pages/admin/
  whiteLabel/
    WhiteLabelCompaniesTab.jsx  Super Admin > White Label: the list, the create form, Enable/Disable (no delete).
    WhiteLabelCompanyPanel.jsx  The settings of one company (opens from the list): settings form, keys, webhook, test link.
    whiteLabelCompany.js        Pure helpers for the create form and the list.
    WhiteLabelSettingsForm.jsx Slug/branding, services, specialties, eligibility, price display, invoice details, status.
    WhiteLabelKeysPanel.jsx    List keys with kid, add key, rotate, retire.
    WhiteLabelTestLink.jsx     Generates a test link for a draft/test partner.
    WhiteLabelWebhookPanel.jsx URL, secret rotate, event toggles, shared documents, delivery log with replay.
tests (node:test, `.test.mjs`, same style as the existing ones)
  utils/whiteLabel/hostBridge.test.mjs
  utils/whiteLabel/tokenFromHash.test.mjs
  utils/whiteLabel/patientFields.test.mjs
```

### Docs and deploy

```
docs/white-label-structure.md     This file.
docs/white-label-report.md        Final report (end of the last phase).
docs/white-label-partner-guide.md Integration guide to hand to a partner: token claims, key setup, bridge messages, WebView/iframe settings.
```

---

## 2. Routes and APIs

### Frontend routes (all no-index, no site chrome)

| Route | Screen |
|---|---|
| `/white-label/:partnerSlug` | Home (after session) |
| `/white-label/:partnerSlug/book` | Booking steps 1-3 (step kept in state and `?step=`) |
| `/white-label/:partnerSlug/sent/:appointmentId` | Booking sent |
| `/white-label/:partnerSlug/appointments` | My Appointments |
| `/white-label/:partnerSlug/appointments/:id` | Appointment detail |
| `/white-label/:partnerSlug/call/:id` | Consultation call |
| `/white-label/:partnerSlug/documents` | My Documents |
| `/white-label/:partnerSlug/documents/:type/:id` | Document viewer |
| `/white-label/:partnerSlug/account` | Account |

All routes are children of the single `WhiteLabelApp` route, so `App.jsx` gets one new `<Route path="/white-label/:partnerSlug/*">`. The token is read only on first load from `#token=`, then removed from the address bar.

### Backend: patient side (`/api/white-label`, Bearer token, role `user` plus `user.partner`)

Auth shorthand: **none** = public; **WL** = `verifyUserToken` + `whiteLabelOnly` (user must belong to a partner with white label enabled; every query is filtered by `req.whiteLabel.partner` and `req.user.id`).

| Method + path | Auth | Request | Response |
|---|---|---|---|
| `GET /api/white-label/partners/:slug/public` | none, rate limited | none | `{ name, logoUrl, primaryColor, services[], status }` for the error screens and the header before sign-in. No secrets. |
| `POST /api/white-label/session` | none, strict rate limit (per IP and per partner) | `{ token: "<partner JWT>" }` | 200 `{ accessToken, refreshToken, expiresIn, user{ id, name, email, phone, dob, gender, country, city }, partner{ slug, name, logoUrl, primaryColor, services[], specialties[], priceDisplay{ amount, currency } }, policy{ number, status }, readOnlyFields[] }`. 401 `{ code: "token_expired" | "token_invalid" | "token_reused" | "policy_inactive" | "partner_disabled" | "partner_not_live" , msg }`. No `Set-Cookie`. |
| `POST /api/white-label/session/refresh` | refresh token in body | `{ refreshToken }` | `{ accessToken, refreshToken, expiresIn }`. See Q1. Re-checks partner and policy are still active. |
| `GET /api/white-label/me` | WL | none | Same `user`, `partner`, `policy` as above (used after reload within a session). |
| `GET /api/white-label/specialties` | WL | none | Specialties and concerns, filtered by the partner's enabled specialties. Source: existing healthcare data. |
| `GET /api/white-label/slots` | WL | `?specialty=&date=&tz=` | `{ date, slots: [{ time, available }] }` |
| `POST /api/white-label/uploads/presign` | WL | `{ name, type, size }` | Same shape as `/api/upload/presign` (reuses it). Folder scoped to the partner. |
| `POST /api/white-label/appointments` | WL | `{ specialty, concern, consultationType: "video"\|"house-call"\|"in-clinic", forWhom: "self"\|"other", patient{ firstName, lastName, email, phone, dob, gender, country, city }, date, time, patientTimezone, problem (<=1000), medicalReports[], consent{ telehealth: true, adult: true, version }, visitAddress? , clinicId? }` | 201 `{ appointment: <serialized>, caseNumber }`. Server forces: `status "pending"`, `consultationPrice 0`, `paymentStatus "unpaid"`, `paymentGateway ""`, `billing { type "partner", partner, partnerCase }`. Ignores any price/status/partner the client sends. |
| `GET /api/white-label/appointments` | WL | `?status=pending\|confirmed\|completed` | `{ counts{ pending, confirmed, completed }, items[] }` |
| `GET /api/white-label/appointments/:id` | WL | none | One serialized appointment + tracker stage + `canJoin` + document list. 404 (not 403) if it is not the caller's. |
| `GET /api/white-label/documents` | WL | `?type=` | `{ prescriptions[], consultationReports[], certificates[], medicalReports[], uploads[] }` (list fields only). |
| `GET /api/white-label/documents/:type/:id/download` | WL | none | `{ url, expiresAt }` signed URL, or streamed PDF where existing code streams (consultation report, prescription slip). |
| `POST /api/white-label/events` | WL | `{ type: "step"\|..., ... }` | Optional, only if we need server-side funnel counts. **Off unless you say yes (Q10).** |

Reused as is (they already work with the white label token because it is a normal user Bearer token): `GET /api/rtc/ice-servers`, Socket.IO handshake, `GET /api/appointments/patient/:id` is **not** used by the white label pages; they use the scoped endpoints above so admin-only fields cannot leak.

### Backend: superadmin (`/api/superadmin/white-label`, `verifyAdminToken` + `superAdminOnly`)

| Method + path | Request | Response |
|---|---|---|
| `GET /partners` | none | `{ items }`: white label companies only (code, name, slug, active, enabled, status, active keys, webhook set, visit types, bookings). |
| `POST /partners` | `{ companyName, slug?, contactPersonName?, contactEmail?, contactPhone?, country?, address?, billingCurrency? }` | Creates a company with `kind: "white-label"`, off, `draft`, no keys, **no login account** (one can be linked later: a `User` with role `partner` and `partner: <id>`). The slug is the token issuer and is fixed after creation. |
| `PUT /partners/:id/active` | `{ active: boolean, reason? }` | Disable or re-enable the company (`Partner.status`). There is no delete. |
| `GET /partners/:id` | none | Full `whiteLabel` object (secrets masked: only last 4 of webhook secret, public keys, never private keys). |
| `PUT /partners/:id` | any of `{ enabled, theme{ primary, logoKey }, allowedOrigins[], services[], specialties[], eligibility{ mode, verifyUrl }, priceDisplay{ amount, currency }, invoice{...}, sharedDocuments[], status }` | Updated object. Validates origins (https only), colours, URLs. Slug changes go through the existing partner edit route and are blocked while status is `live`. |
| `POST /partners/:id/keys` | `{ publicKey (PEM, RS256) }` | `{ kid }` |
| `POST /partners/:id/keys/:kid/retire` | none | `{ ok }` (a key is only removed after a grace period so in-flight tokens still verify) |
| `POST /partners/:id/test-link` | `{ policyNumber?, name?, email? }` | `{ url }` signed with the partner's test key. Only for status `draft`/`test`. |
| `PUT /partners/:id/webhook` | `{ url, events[] }` | masked config |
| `POST /partners/:id/webhook/rotate-secret` | none | `{ secret }` (shown once) |
| `GET /partners/:id/webhook/logs` | `?page=&status=` | delivery log rows |
| `POST /partners/:id/webhook/logs/:logId/replay` | none | `{ ok }` |
| `POST /partners/:id/webhook/test` | none | sends a `ping` event, returns the result |

### Partner JWT (what the partner signs)

Header `{ alg: "RS256", kid }`. Claims: `iss` (partner slug), `aud` ("humancare-white-label"), `sub` (partner's customer id → `externalId`), `exp` (max 5 min after `iat`), `iat`, `jti`, `name`, `email`, `phone?`, `dob?`, `gender?`, `country?`, `city?`, `policy { number, status, validFrom, validTo, destination? }`. Documented in `white-label-partner-guide.md`.

### Webhook payload

`POST <webhookUrl>` with headers `X-Humancare-Signature: sha256=<hmac>`, `X-Humancare-Event`, `X-Humancare-Delivery` (uuid), `X-Humancare-Timestamp`. Body `{ id, event, createdAt, partner, customer{ externalId, policyNumber }, appointment{ id, caseNumber, status, specialty, consultationType, scheduledAt }, doctor?{ name, specialty }, documents?[{ type, id, downloadUrl, expiresAt }] }`. Events: `case.created`, `doctor.assigned`, `appointment.confirmed`, `consultation.started`, `consultation.completed`, `documents.issued`. The signature covers `timestamp + "." + rawBody`. The partner replies 2xx; anything else retries.

---

## 3. Database changes

**`Partner` (additive, all optional, defaults make old records behave as today):**
`whiteLabel: { enabled: Boolean (false), status: "draft"|"test"|"live" ("draft"), theme{ primary, logoKey }, allowedOrigins [String], keys [{ kid, publicKey, active, createdAt, retiredAt }], testKeyPair{ kid, publicKey, privateKeyEnc } (only draft/test), webhook{ url, secretEnc, events [String] }, services ["video","house-call","in-clinic"], specialties [String] (empty = all), sharedDocuments [String], eligibility{ mode "token"|"verifyUrl", verifyUrl }, priceDisplay{ amount, currency }, invoice{ billToName, address, taxId, paymentTerms } }`.
Index: none needed (looked up by existing unique `slug`).

**`User` (additive):** `externalId: String` (default ""), `whiteLabel: { policyNumber, lastSessionAt }`. `partner` already exists. `registrationSubType: "white-label"` already allowed (free string).
Index: **partial unique** `{ partner: 1, externalId: 1 }` where `externalId` is a non-empty string, so no existing user is affected.
Open point Q2: `email` is required and globally unique on `User`.

**`Appointment` (additive):** `billing: { type: "patient"|"partner" (default "patient" via absent), partner: ObjectId, partnerCase: ObjectId }`, plus `consultationType: "video"|"house-call"|"in-clinic"` (default "" read as video) and `visitDetails { address, clinicName }`. Existing documents have no `billing` and read as patient-paid.
Indexes: `{ "billing.partner": 1, createdAt: -1 }` (sparse/partial on `billing.type: "partner"`).

**`PartnerCase` (additive):** `source: "partner-portal"|"white-label"` (absent = partner-portal), `externalId`, `policyNumber`. Existing `linkedAppointment` is used. Index `{ partner: 1, source: 1, createdAt: -1 }`. Case statuses `submitted → assigned → in-progress → completed` are advanced from the appointment's own transitions (by `webhookEvents` hook points), so admins do not need to update two places.

**New `WhiteLabelTokenUse`:** `{ partner, jti, usedAt, expiresAt }`. Unique `{ partner: 1, jti: 1 }`. TTL index on `expiresAt` (`expireAfterSeconds: 0`).

**New `WhiteLabelWebhookLog`:** `{ partner, appointment, event, deliveryId, attempt, status: "pending"|"sent"|"failed"|"dead", responseCode, error (truncated, no PHI), nextAttemptAt, payloadHash, createdAt }`. Indexes `{ partner: 1, createdAt: -1 }`, `{ status: 1, nextAttemptAt: 1 }`, TTL 90 days on `createdAt`. The payload is rebuilt on retry; it is not stored, so no health data sits in the log.

**Session:** reuses the existing `Session` collection (role `user`), no schema change.

No data migration. No existing field changes meaning.

---

## 4. Changes to existing files (all additive)

| File | What I add | Why |
|---|---|---|
| `backend/models/Partner.js` | the `whiteLabel` sub-object | per-partner settings |
| `backend/models/User.js` | `externalId`, `whiteLabel`, partial unique index | identify partner customers |
| `backend/models/Appointment.js` | `billing`, `consultationType`, `visitDetails`, one index | mark partner-covered, tag partner |
| `backend/models/PartnerCase.js` | `source`, `externalId`, `policyNumber`, one index | case from white label shows in Admin and partner portal |
| `backend/server.js` | two `app.use` lines (`/api/white-label`, `/api/superadmin/white-label`); register `whiteLabelWebhookJob`; add the white label origin(s) to CORS allowlist from `allowedOrigins` of live partners | mount routes, run retries, let the framed page call the API |
| `backend/middleware/verifyToken.js` | nothing planned. A new exported helper `signAccessToken` is already exported. If Q1 picks the refresh-token route I add a `whiteLabel` claim only in my own service, not here | keep existing auth untouched |
| `backend/controllers/appointmentController.js` (`confirmAppointment`, `completeAppointment`) | one line each: `notifyWhiteLabel("appointment.confirmed" / "consultation.completed", appointment)` after the response | webhooks |
| `backend/utils/adminBookingActions.js` (`assignDoctor`) | one line: `notifyWhiteLabel("doctor.assigned", ...)` and case status sync | webhooks, PartnerCase sync |
| socket join handler in `server.js` where the room starts | one line: `consultation.started` | webhook |
| `backend/controllers/medicalController.js`, `consultationReportController.js`, `utils/medicalReportService.js` | one line after a prescription / report / certificate is created: `notifyWhiteLabel("documents.issued", ...)` | webhook |
| `backend/utils/adminBookingList.js`, `bookingEntryList.js`, `countryChangeLog.js` | where they test `paymentStatus === "paid"` I add `|| billing.type === "partner"` **only if** the test shows an admin screen hides or mislabels these bookings; otherwise untouched | partner-covered bookings are not "paid" but must not look broken |
| `backend/routes/upload.js` | none planned: `/presign` already accepts any signed-in user. The white label endpoint calls the same helper with a partner folder | reuse |
| `backend/routes/superadmin.js` | none: white label settings live in their own route file | keep file small |
| `frontend/src/api.js` | (a) `"/api/white-label"` in `inferAuthRoleFromUrl` returns `"user"`; (b) `AUTH_BOOTSTRAP_URL_RE` also matches `/api/white-label/session`; (c) a small exported `setWhiteLabelSessionHandlers({ refresh })` so a 401 on a white label call runs the white label refresh instead of `/api/auth/refresh`, and `withCredentials: false` for white label requests | memory-only session, no cookies |
| `frontend/src/App.jsx` | one lazy import and one `<Route path="/white-label/:partnerSlug/*">`; the existing "hide header/footer/cookie banner/chat/GTM" checks get `/white-label` added to their path lists | new routes, no site chrome |
| `frontend/src/pages/VideoCall.jsx` | a single optional prop `exitMode` (default undefined = today's behaviour). When `"whiteLabel"`: the exit targets (`/user/dashboard`, `/user/my-records`, `resolveHomePath()`) become `/white-label/<slug>/appointments/<id>` and `close` is posted to the host. Nothing else changes | call inside the white label layout |
| `frontend/src/socket.js` | none expected | reuse |
| `frontend/src/seo/routes.js` | `"/white-label"` added to `NOINDEX_PREFIXES` | keep out of search and sitemap |
| `frontend/render.yaml` | rewrite rules `/white-label` and `/white-label/*` -> `/200.html` (required by `check:seo`) | SPA route |
| `frontend/src/pages/admin/SuperAdminDashboard.jsx` | a "White Label" menu entry under Partner Companies, rendering `WhiteLabelCompaniesTab` | superadmin editing (Partner Companies itself has no white label settings) |
| `frontend/index.html` | none | the meta CSP stays |

Each row above is an addition; no existing line is removed or reworded. Roles, cookies, login, refresh and the normal booking/payment flow are untouched.

---

## 5. Reuse list

- **Models:** `Partner`, `PartnerCase`, `Appointment`, `User`, `Session`, `Prescription`, `ConsultationNote` / `ConsultationReport`, `MedicalCertificate`, `MedicalReport`, `ManualInvoice`, `HealthcareCategory/Specialty/Condition`, `CategoryPricing` (for the struck-through price).
- **Auth:** `verifyUserToken`, `signAccessToken` / `signRefreshToken`, `Session`, `validateDecodedSession`, `recordSecurityEvent`, `buildKeyedLimiter` in `rateLimiters.js` (session endpoint limiter).
- **Booking:** the validation helpers in `appointmentController.js` (date/time/timezone, `resolvedUtc`, report checking `checkedReports`, `bookingSourceFor`, `notifyAppointmentBooked`, `notifyAdminAppointmentBooked`); the socket `new-appointment` emits.
- **Partner cases:** `utils/partnerCaseHelpers.js` (sanitisers, serializers), `generateCaseNumber` logic, `ManualInvoice` invoicing, Admin → Partner Cases screens (they just show the new rows).
- **Admin flow:** `adminBookings` assign-doctor action, doctor `confirmAppointment`, existing completion and notes.
- **Uploads:** `/api/upload/presign`, `check-reports`, S3 helpers, `withPresignedMedicalReports`.
- **Documents:** the existing patient endpoints' serializers and signature/PDF generation (`getMyPrescriptions`, `getMyMedicalCertificates`, `getMyMedicalReports`, `downloadMyMedicalReport`, `consultationReports` patient scope, `RxSlip`, `medicalReportPdf`).
- **Call:** `VideoCall.jsx`, `socket.js`, `/api/rtc/ice-servers`, `appointmentRoomAccess.js`, the audio fallback already inside `VideoCall`.
- **Encryption:** the existing AES helper used for mailbox secrets (`emailCrypto` / `phiCrypto`) for the webhook secret and test private key. Which of the two I will pick when I open them in Phase 1.
- **Frontend:** `api.js`, `utils/directUpload.js`, `utils/bookingSource.js`, `utils/binaryPayload.js`, existing consent text and links from `AppointmentBookingForm.jsx`, existing timezone helpers in `utils/booking.js`, the Partner Companies tab layout and form styles.

---

## 6. Phases

Each phase ends with a commit on branch `white-label` (from `uat`). Sizes are rough working days for one developer including tests.

**Phase 1: Backend foundation + superadmin tab (4-5 days)**
Partner/User/Appointment/PartnerCase fields, `WhiteLabelTokenUse`, token verifier, session service, session + refresh + `/me` + public partner endpoints, rate limits, superadmin White Label tab (settings, keys, test keypair, test link), key rotation.
*You can test:* create a test partner in superadmin, generate a test link, call `POST /api/white-label/session` with it (curl), see the 401 codes for expired, tampered, reused, wrong key, disabled partner, `draft` on production. No UI for patients yet.

**Phase 2: Frontend shell, sign-in and Home (3-4 days)**
Route, host bridge, token-from-hash, memory-only session in `api.js`, layout (app + website via container query), Home, Account, auth error screens, no-index + render rewrite.
*You can test:* open the test link in a normal browser at narrow and wide widths, then in an Android WebView / iOS WKWebView harness. Lands signed in on Home; error screens for bad tokens; reload keeps the session; `ready` / `auth` messages visible in the host.

**Phase 3: Booking and admin hand-off (5-6 days)**
Specialties/concerns/slots/uploads endpoints, 4-step booking, appointment + PartnerCase transaction, My Appointments, Sent screen, covered-booking checks across the codebase, admin assign and doctor confirm on these appointments, notifications to admin/doctor.
*You can test:* book with no payment; see it in Admin → Partners Cases and Bookings; assign a doctor; doctor confirms; the patient screen shows "Doctor confirms"; amounts show ₹0 (Covered); another partner's user cannot see it.

**Phase 4: Consultation and documents (4-5 days)**
`exitMode` on `VideoCall`, call screen, camera/mic-denied message, house call and clinic detail cards, documents endpoints, document viewers, Download PDF.
*You can test:* join the video call from the white label page with a real doctor, finish it, then see prescription, consultation report, certificate and uploads under My Documents and on the completed card, and download each PDF.

**Phase 5: Webhooks (3-4 days)**
`webhookService`, event hooks at the existing change points, HMAC signing, retry job, delivery log and replay in superadmin, per-partner shared document filter.
*You can test:* point the webhook at a request catcher; trigger all six events; fail the endpoint on purpose and watch retries and the log; verify the signature with the sample verifier.

**Phase 6: Hardening, iframe subdomain plan, report (2-3 days)**
Security review of the new routes, tenant isolation test sweep, logs check (no tokens or health data), `npm run build:local`, lint on touched files, existing tests, partner guide, `white-label-report.md`, the subdomain/`frame-ancestors` instructions for Render (not created until you approve).
*You can test:* full end-to-end script with a test partner; try framing from a non-allowed origin and see it blocked.

Total about 21-27 working days. Phases 1+2 alone give you a signed-in white label home for app WebViews. The website iframe path needs the subdomain (Phase 6, your call).

---

## 7. Questions and approved answers

| # | Decision |
|---|---|
| Q1 | Option (a). `/session` returns a refresh token, rotated on use, valid for the 8h Session. Stored in **sessionStorage** (survives a WebView reload; never a cookie, never localStorage). The optional `token_request` host message is a fallback. |
| Q2 | Email is **required** in the partner token. Every white label User gets an internal login email `<externalId>.<slug>@wl.humancareconnect.invalid` (unique, never emailed). The real email goes in a new `contactEmail` field and in `patientDetails`. Never link to an existing normal account; never refuse because of an email clash. |
| Q3 | Same `User`; patient details per appointment; policy number on the case. |
| Q4 | Date/time is a **request**; admin can change it when assigning. Slots come from a per-partner daily window (default 08:00-22:00 patient local time, 30-min steps). A slot is full when it has N pending/confirmed requests for that specialty (N per partner, default 3). |
| Q5 | Additive `exitMode` prop on `VideoCall.jsx` approved. It must also hide links to the normal user dashboard during the call. A test proves the normal call flow is unchanged. |
| Q6 | Struck-through price from `CategoryPricing` for the specialty; optional override on the partner record. |
| Q7 | House call = address entered at booking (prefilled from the token if sent). Clinic = pick from `ClinicListing` filtered by the patient's city. Both are requests that admin confirms. |
| Q8 | `wl.humancareconnect.co` is fine. App WebView on the main domain ships first. The subdomain is not created without approval. |
| Q9 | Use an existing environment flag if one exists, otherwise `WHITE_LABEL_ENV`. (Phase 1 finding below.) |
| Q10 | Per-partner switch for patient emails/pushes, default off. In-app bell and Upcoming card always work. |
| Q11 | Server-to-server, 3 s timeout, fail closed with a clear "can't verify your policy right now, try again" screen. A successful check is cached for 10 minutes. |
| Q12 | Test keys only for draft/test partners, deleted when the partner goes live. |
| Q13 | Real list from the healthcare tables. Default for a new partner: General Practitioner, Pediatrics, Dermatology. |
| Q14 | English only. Currency from the partner's `priceDisplay.currency`, default INR. |

## 8. Changes after review

1. The prototype HTML is read fully before any Phase 2 UI work; the UI must match it.
2. `docs/white-label-partner-guide.md` moves from Phase 6 to **Phase 2**.
3. Admin booking lists show partner bookings as **"Covered (<Partner>)"**, not unpaid. This is no longer conditional (section 4 row for `adminBookingList.js` / `bookingEntryList.js` is now mandatory, done in Phase 3).
4. The partner JWT, refresh token and health data are never logged (errors log codes and ids only).
5. **Branch rule:** all work is on the single branch `white-lable`, one commit per phase, no push, no merge, no other branches.

### Schema additions caused by the answers (additive)

- `Partner.whiteLabel.booking: { windowStart "08:00", windowEnd "22:00", slotMinutes 30, maxPerSlot 3 }`
- `Partner.whiteLabel.notifications: { patientEmail: false, patientPush: false }`
- `Partner.whiteLabel.priceDisplay: { amount (optional override), currency "INR" }`; default specialties `["General Practitioner","Pediatrics","Dermatology"]`
- `Partner.whiteLabel.eligibility: { mode, verifyUrl, timeoutMs 3000, cacheSeconds 600 }`
- `User.contactEmail` (real email from the token), `User.externalId`
- Eligibility cache: in-process LRU keyed by `partner:policy` (10 min), no collection needed.
- `WhiteLabelRefreshToken` collection is **not** needed: the refresh token is the existing `Session`-bound refresh JWT; rotation is tracked by a `refreshJti` on the white label session record (new model `WhiteLabelSession`: `{ session, partner, user, refreshJti, expiresAt }`, TTL index).

## 9. Phase 1 findings and decisions (written during Phase 1)

- **Environment flag:** no existing "staging" flag exists (only `NODE_ENV`, and UAT runs as non-production). `WHITE_LABEL_ENV=staging` is used; unset means production, the safe side. **Set `WHITE_LABEL_ENV=staging` on the UAT backend.**
- **Status meaning:** `draft` = nobody can open it (anywhere); `test` = staging only; `live` = anywhere. Test links need status `test`. A test key pair can exist for draft/test and is deleted on go-live.
- **Refresh token:** an opaque random value stored only as a SHA-256 hash in `WhiteLabelSession` (not a JWT), rotated on every use. The previous token is kept; presenting it again within 10 s returns a harmless 409 (retry / two tabs), later than that revokes the whole session (copied token). The 8 h Session end is never extended. `WhiteLabelSession` replaces the `refreshJti` idea in section 8.
- **Order inside `POST /session`:** verify token, policy check, then consume the one-time `jti`, so a temporary partner outage ("can't verify your policy") does not burn the customer's link.
- **Internal login email** gets a short hash suffix when the partner's customer id has upper-case letters, so ids that differ only by case never collide on the unique email.
- **Webhook secret and the test private key** use the existing AES helper (`utils/phiCrypto.js`), no new environment variable.
- **CORS:** nothing changes in Phase 1 (the page is loaded top-level in app WebViews on our own domain). Partner `allowedOrigins` are stored now and used in Phase 6 for the iframe subdomain.
- **Not done in Phase 1 (by design):** `Appointment` / `PartnerCase` fields (Phase 3), webhook routes and log model (Phase 5), logo upload (the Logo field is a file key text box for now).

## 10. Company login and read-only dashboard

People at a white label company sign in at `/white-label-company/login` and see their company's cases. It is a separate login, not a `User` and not the partner portal (`/api/partner/*` now answers 403 for a white label company).

### Why it is separate
- Its own collection (`WhiteLabelCompanyUser`), so no role, cookie or token of another login can be mistaken for it.
- Its own signing key `WL_COMPANY_JWT_SECRET`, plus `typ: "wl-company"` and `aud: "humancare-wl-company"` in every token. A token signed with `JWT_SECRET` never verifies here, and the reverse. In production the key is required (the server refuses to start without it; at least 32 characters; must differ from `JWT_SECRET`). Outside production a key derived from `JWT_SECRET` is used.
- Its own cookies: `wlc_access` (15 min, path `/api/white-label-company`) and `wlc_refresh` (path `/api/white-label-company/v1/auth`, rotating, 8 h absolute). Both HttpOnly; Secure and SameSite=None in production, Lax elsewhere; cleared on logout.
- The company is always the signed-in user's own (`user.partner`), loaded on every request together with the session. Nothing about the company comes from the request or the token. A user, session or company that is disabled or closed stops working on the next request.

### Backend files
`models/WhiteLabelCompanyUser.js`, `WhiteLabelCompanySession.js`, `WhiteLabelCompanyAudit.js`; `services/whiteLabelCompany/` (`config`, `tokenService`, `sessionService`, `authService`, `cookies`, `audit`, `mailService`, `validators`, `serializers`, `caseService`); `middleware/whiteLabelCompanyAuth.js`; `routes/whiteLabelCompany.js`; `routes/superadminWhiteLabelUsers.js`; `scripts/migrateWhiteLabelPartnerLogins.js`.

### Company routes (`/api/white-label-company/v1`)
| Route | Notes |
|---|---|
| `POST /auth/login` | Same answer for unknown email, wrong password, locked, disabled, closed company. Limited per email and per address. Five failures lock 15 minutes (longer on repeats). |
| `POST /auth/refresh` | Rotates the refresh token. An old token used after a 10 s grace revokes the session. |
| `POST /auth/logout` | Revokes the session and clears both cookies. |
| `GET /auth/me` | Name, email, company name and the three brand colours. |
| `POST /auth/set-password` `{token, password}` | One-time token (invite 48 h, reset 1 h). Password policy and last-5 history apply. Signs out every other session. |
| `POST /auth/forgot` `{email}` | Always 202. Only a real active user at an open company gets an email. |
| `GET /summary` | Counts by status. |
| `GET /cases` | `status`, `visitType`, `from`, `to`, `q`, `page` (max 1000), `limit` (max 50, default 20). Newest first. |
| `GET /cases/:id` | 404 for another company's case, a case that is not a white label booking, or a bad id. |

Every write needs the header `X-Client: wl-company` and a JSON body (cookie CSRF guard). Responses carry `Cache-Control: no-store`, `Referrer-Policy: no-referrer` and `X-Request-Id`.

### What a case shows
Built field by field in `serializers.js`: id, case number, the partner's `externalId` (reference), `policyNumber`, patient name, visit type, status, urgency, ASAP flag, requested date and time, doctor name and specialty, scheduled date and time, created and updated times, and `timeline` of `{status, at}`. Never: reason for visit, messages, attachments, admin notes, video link, amounts and invoices, who changed a status, addresses, phone, date of birth, gender. Data comes from `PartnerCase` with `{partner, source: "white-label"}`; the doctor and appointment are read in two batched queries.

### Super Admin routes (`/api/superadmin/white-label/partners/:id/users`)
`GET` (list), `POST {name,email}` (create and invite, max 10), `POST /:uid/resend-invite`, `POST /:uid/reset-password`, `PUT /:uid/active {active}`. A standard company answers 404. There is no delete. Disabling a user, or disabling the company, revokes sessions. Links are only emailed, never returned.

### Database
- `whitelabelcompanyusers`: unique `email`; `{partner, status}`; unique sparse `tokenHash` (SHA-256 of the one-time token; the token itself is never stored).
- `whitelabelcompanysessions`: `user`; `refreshHash` (hash only); TTL on `expiresAt`.
- `whitelabelcompanyaudits`: `event`, `user`, `partner`, `at`; TTL one year. Holds ids and event names only.
- `partnercases`: new `{partner, source, status, createdAt:-1}` and `{partner, externalId}`.
- `passwordhistories`: `userType` accepts `white-label-company`.

### Frontend
`pages/whiteLabelCompany/` (`CompanyApp`, `CompanyAuthPages`, `CompanyDashboard`, `CompanyCaseDetail`, `CompanyContext`, `companyApi`, `companyLogic`, `company.css`); `pages/admin/whiteLabel/WhiteLabelUsersPanel.jsx` and `whiteLabelUsers.js`. The set-password page reads the token from the URL fragment and removes it with `history.replaceState` straight away. The dashboard has its own axios client (it does not use `src/api.js`). The routes are no-index and listed in `render.yaml` and `seo/routes.js`.
