# White label platform: handoff

This handoff is for a Claude that cannot see the repository. It describes branch `white-lable` in the git worktree
`D:\Humancare connect\connect-wl`, at commit `9314c68d` (2026-12-11).

Every statement comes from the code, the git history or the docs in `docs/`. Anything that is unclear or not checked is
marked **Unclear** or **Not checked**.

Longer sources in the repo, for anyone who can open them:

- `docs/white-label-structure.md`: the original plan and the approved answers Q1 to Q14.
- `docs/white-label-final-report.md`: phases 1 to 6, routes, decisions, go-live checklist.
- `docs/white-label-new-ui.md`: the current "Virtual visit" UI.
- `docs/white-label-partner-guide.md`: for partner developers.
- `docs/white-label-iframe-plan.md`: iframe launch plan, not built.

---

## 1. Purpose

Humancare Connect is a telemedicine site. Its normal patients sign up, book a doctor, pay (Stripe, Razorpay or PayPal)
and join a video call.

The **white label platform** lets a **partner** offer Humancare consultations to its own customers inside its own app
or website, under its own name and colours. A partner is typically an insurer (for example a travel insurer); the
docs name Acko as the first partner. The partner's customers are the **end patients**.

How it differs from the main platform:

| | Main platform | White label |
|---|---|---|
| Sign-in | Email/password or Google, cookies | The partner signs a short-lived token (RS256 JWT) for one customer. The page opens at `/white-label/<slug>#token=<jwt>`. There is no Humancare login and no cookies. |
| Payment | The patient pays | ₹0 to the patient. The booking is "covered": `billing.type = "partner"`, and the partner is invoiced later. No payment code runs. |
| Look | The Humancare site and patient dashboard | A phone-style "Virtual visit" app in the partner's brand colours. No site header, footer, cookie banner or chat. |
| Booking | The patient picks doctor, time and pays | The patient sends a **request**. A Humancare admin assigns the doctor, the doctor confirms. |
| Notifications | Email and push | An in-app bell, plus signed webhooks to the partner. Humancare emails and pushes to these patients are off unless the partner's switch is on. |
| Record | `Appointment` | `Appointment` plus a linked `PartnerCase` (the partner's case file), made in one transaction |

Visit types:

- **Virtual visit**: video, always offered.
- **House call**: offered only if enabled for the partner.
- **Clinic visit**: offered only if enabled for the partner.

---

## 2. Tech stack and structure

### Stack

- **Backend:** Node (v24.14.0 on the dev machine), Express 5 (`^5.2.1`), Mongoose 9 (`^9.3.3`) on MongoDB, Socket.IO 4
  for calls, `jsonwebtoken`. Tests use `node:test` with `mongodb-memory-server`.
- **Frontend:** React 19, React Router 7, Vite 8, Tailwind 4 (not used by the white label pages, which have their own
  CSS), axios. Unit tests are `*.test.mjs` files run with `node --test`.
- **Storage:** AWS S3 for uploads; signed links are made locally with the AWS SDK.
- **e2e:** Playwright in `e2e/`.

### Folder layout

```
connect-wl/
  backend/
    server.js                              mounts /api/white-label, /api/superadmin/white-label, the guard, the webhook job
    routes/whiteLabel.js                   patient API
    routes/superadminWhiteLabel.js         Super Admin API
    routes/adminBookings.js                shared admin bookings API (assign, alternate, clinics...)
    middleware/whiteLabelAuth.js           whiteLabelOnly gate
    middleware/blockWhiteLabelSessions.js  guard on all of /api
    models/                                Partner, PartnerCase, Appointment, User (shared, with white label fields),
                                           WhiteLabelSession, WhiteLabelTokenUse, WhiteLabelNotification,
                                           WhiteLabelWebhookDelivery
    services/whiteLabel/                   bookingService, bookingSync, eligibilityService, errors, indianStates,
                                           keyService, notificationGate, partnerConfig, safeHttp, serializers,
                                           sessionService, tokenVerifier, webhookService
    jobs/whiteLabelWebhookJob.js           webhook retry job, runs every minute
    utils/adminBookingActions.js           shared admin actions; holds the covered-booking specialty and clinic rules
    utils/adminBookingList.js              shared admin list; coveredRowFields() adds the "covered" block
    tests/whiteLabel*.test.js              10 files, plus tests/helpers/whiteLabelKit.js
  frontend/src/
    App.jsx                                one lazy route /white-label/:partnerSlug/*; it renders without site chrome
    api.js                                 shared axios; separate "whitelabel" token bucket, white label refresh on 401
    api/whiteLabelApi.js                   wrappers for /api/white-label
    context/WhiteLabelContext.jsx          session state (loading / ready / error), branding, host bridge
    pages/whiteLabel/                      WhiteLabelApp, WlBoot, WlHome, WlFlow, WlStatus, WlVisits, WlComplete,
                                           WlRecords, WlNotes, WhiteLabelCall, WhiteLabelAuthError, WlParts, WlIcons,
                                           useWlData, wlShared, design.css, wlx.css
    utils/whiteLabel/                      plain helpers with tests: visitFlow, visitStatus, consultationType, brand,
                                           careSearch, sessionManager, sessionStore, tokenFromHash, hostBridge,
                                           indianStates, dashboardFormat, ...
    pages/admin/whiteLabel/WhiteLabelCompaniesTab.jsx   Super Admin > White Label: list, create form, Enable/Disable
    pages/admin/whiteLabel/WhiteLabelCompanyPanel.jsx   settings of one company
    pages/admin/whiteLabel/                settings form, keys panel, test link, webhook panel
    pages/admin/AdminAssignDoctor.jsx      shared assign-doctor page (white label additions inside)
    pages/admin/appointments/              assignPageLogic.js, AssignClinicField.jsx, bookingApi.js, BookingsTable.jsx
    pages/VideoCall.jsx                    shared call page; white label passes exitMode="white-label"
  docs/                                    white label docs; docs/design/ holds design HTML (never committed, see 11)
  e2e/                                     Playwright
```

Helper scripts outside the repo, in `D:\Humancare connect\wl-tools\`:

- `wl-link.js` prints a fresh test link for partner slug `test`.
- `wl-long-call.js [minutes]` runs a two-party long-call token-renewal check.
- `wl-screens.js` takes screenshots.
- The folder also holds screenshot folders and overnight run outputs.

### Running the dev servers

| Server | Command | Port |
|---|---|---|
| Backend | `cd backend && npm run dev` (nodemon), or `node server.js` | 5000 (`PORT`) |
| Frontend | `cd frontend && npm run dev` (Vite) | 5173 |

- On this project the backend has been run with plain `node server.js`, so **restart it after a backend edit**.
- Test link: `node "D:/Humancare connect/wl-tools/wl-link.js"`. It prints `http://localhost:5173/white-label/test#token=...`
  for test partner `test` (PTR-0001, customer "Rahul Mehta").

### Environment variables (names only)

White label specific:

- `WHITE_LABEL_ENV`: `staging` on UAT. Unset means production, which refuses `test` partners.
- `WHITE_LABEL_WEBHOOK_INTERVAL_MS`: webhook job interval.
- `WL_BOOKING_STRICT_ADDRESS`: default off. Off accepts the booking body an older page sends (a house call without a ZIP, a
  clinic visit without an address, a video visit without a city). On requires the patient's address and ZIP for a house
  call and a clinic visit. Read in one place, `services/whiteLabel/partnerConfig.js` (`isStrictAddress`).
- `ACCESS_TOKEN_TTL`: shared. It was set to `2m` only for a quick long-call test; never set it like that in production.

Shared ones the white label code relies on:

- `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL`, `NODE_ENV`, `PORT`, `CORS_ALLOWED_ORIGINS`
- S3: `AWS_S3_BUCKET` / `S3_BUCKET_NAME`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
- Encryption of the webhook secret and test private key: `PHI_ENCRYPTION_KEY`, `PHI_ENCRYPTION_KEY_VERSION`
- Calls: `TURN_STATIC_AUTH_SECRET`, `RTC_TURN_URLS`, `RTC_STUN_URLS`
- Mail: `SMTP_*`

Frontend: `VITE_API_URL`, `VITE_SOCKET_URL` and the `VITE_RTC_*` call settings. All are shared.

`backend/.env` and `frontend/.env` exist in connect-wl (copied from the main checkout). They are never committed.

### How white label code is kept apart from the main platform

- **Names:** `whiteLabel` in code, `white-label` in URLs and files. The word "embed" is not used.
- **Own files:** own routes, models, services and pages (the lists above).
- **Shared code is changed only by additions:**
  - `VideoCall.jsx` gets `exitMode="white-label"`; without it nothing changes.
  - `MyRecords`, `MyVisitNotes`, `VisitNoteDownload` and `VisitNotePreview` take an optional role.
  - The admin booking list, actions and assign page get the "covered" fields.
  - `sendEmail` and push sending get the notification gate.
- **Frontend token bucket:** `api.js` keeps white label tokens in a separate "whitelabel" bucket, in memory and never
  mixed with the normal "user" tokens. A 401 on a white label call runs the white label refresh, not
  `/api/auth/refresh`.
- **No site chrome:** `App.jsx` renders `/white-label/...` without the site header, footer, cookie banner or chat. The
  pages set `noindex`, and `/white-label` is in the SEO no-index list with a `render.yaml` rewrite.

---

## 3. Partner and tenant model

### The partner record

There is no separate tenant collection. The existing `Partner` model (fields `slug`, `status`, `companyName`, ...)
gets one nested `whiteLabel` object. It is read only through `services/whiteLabel/partnerConfig.js` `getConfig()`,
which fills defaults. The Super Admin edits it at Partner Companies → White Label.

| Setting | Values / default |
|---|---|
| `enabled` | `false` |
| `status` | `draft` (nobody can open it) → `test` (only where `WHITE_LABEL_ENV=staging`) → `live` (anywhere). The partner's own `status` must also be `active`. |
| `theme` | `primary` `#12467A`, `primaryDark` `#0A2A4D`, `primarySoft` `#E8F0FA`, `logoKey`. Only 6-digit hex is accepted. A missing dark/soft colour is mixed from the main one. The old default `#2B3FA3` maps to the new blue set. |
| `keys` | the partner's RS256 public keys, each with a `kid`; can be retired |
| `testKeyPair` | only for draft/test partners; deleted at go-live. The private key is stored encrypted. |
| `services` | any of `video`, `house-call`, `in-clinic`. **Default: all three.** Video is always offered whatever is saved. |
| `specialties` | default `General Practitioner`, `Pediatrics`, `Dermatology` (up to 60). Used for the Need tiles and the admin specialty list. |
| `eligibility` | `mode` `token` (trust the policy claims in the token) or `verifyUrl` (server-to-server check); `timeoutMs` 3000; `cacheSeconds` 600. It fails closed. |
| `booking` | `windowStart` 08:00, `windowEnd` 22:00, `slotMinutes` 30 (15/20/30/60), `maxPerSlot` 3 |
| `notifications` | `patientEmail` false, `patientPush` false |
| `priceDisplay` | `amount` (null = the category price), `currency` `inr` (or usd/eur/gbp); used for the struck-through price |
| `sharedDocuments` | which document types the `documents.ready` webhook may name (default none) |
| `webhook` | `url`, `events`. The secret is made and rotated in Super Admin, shown once and stored encrypted. |
| `allowedOrigins` | stored for a future iframe launch; https only |
| `invoice` | `billToName`, `address`, `taxId`, `paymentTerms` |

### Tokens and sign-in

There is SSO by signed token, not OAuth.

1. The partner signs an RS256 JWT with header `kid`.
   - **Required claims:** `iss` (the slug), `aud` (the `AUDIENCE` constant in `keyService.js`), `sub` (the partner's
     customer id: letters, digits, `._-`, up to 80), `exp` (at most 5 minutes after `iat`, 30 s clock tolerance),
     `iat`, `jti`, `name`, `email`.
   - **Optional claims:** `phone`, `dob` (YYYY-MM-DD), `gender`, `country`, `city`, `state`, `address` (300 characters,
     used for the house call prefill), `policy { number, status, validFrom, validTo }`.
   - Any other claim is dropped.
2. The page reads `#token=` from the URL, removes it from the address bar, and posts it to `POST /api/white-label/session`.
3. The server checks the token, then the policy (eligibility), then consumes the one-time `jti` (`WhiteLabelTokenUse`,
   TTL). This order means a partner outage does not burn the link.
4. The server finds or creates the patient: a normal `User` with role `user`, `partner` and `externalId`.
   - There is a unique partial index on `(partner, externalId)`.
   - The login email is internal and never emailed: `<externalId>.<slug>@wl.humancareconnect.invalid`, with a hash
     suffix if the id has capitals. The real email is stored in `contactEmail`.
   - A white label customer is never linked to an existing normal account.
5. The server returns, in JSON (no cookies):
   - An access token: the normal user access token with an extra signed claim `wl: true`, about 15 minutes in production.
   - A refresh token: random, stored only as a SHA-256 hash in `WhiteLabelSession`, rotated on every use.
     - Reusing the previous token within 10 s gives a harmless 409.
     - Reusing it later revokes the session.
     - Sessions end after 8 hours and are never extended.
6. The page keeps the refresh token in `sessionStorage`, so a reload keeps the session and closing the WebView ends it.
   During a call the page renews every 4 minutes once a peer is connected, and also on a 401 and before a socket
   reconnect.

Errors come back as `{ code, msg }`. Codes seen in the code and docs: `token_expired`, `token_invalid`,
`token_reused`, `policy_inactive`, `partner_disabled`, `partner_not_live`. The page shows a matching error screen.

**Host bridge:** the page sends `postMessage` to React Native, Flutter or an iframe parent. Messages: `ready`, `auth`,
`step`, `booking_sent`, `appointment_confirmed`, `close`, `token_request` (source `humancare-white-label`, version 1).

### How the white label scope is enforced

**Backend:**

- **`whiteLabelOnly`** (every signed-in `/api/white-label` route, after `verifyUserToken`):
  - The token must carry `wl: true`.
  - The user must have role `user`, a `partner`, an `externalId`, and not be disabled.
  - The partner must be open (`assertPartnerOpen`).
  - It sets `req.whiteLabel = { user, partner, config }`. Every query filters by this patient and this partner.
  - A normal patient gets 403 `not_white_label`.
- **`blockWhiteLabelSessions`** (mounted on all of `/api`): a white label token gets 403 `not_available_in_white_label`
  on payments, paid bookings, profile/password, account deletion, Google sign-in and support ticket writes.
  - Uploads are allowed only with `purpose: "wl-booking-report"` or with the `appointmentId` of the patient's own
    confirmed appointment; anything else is 403 `upload_not_allowed`.
  - Allow lists `CALL_ROUTES` and `RECORD_ROUTES` keep the normal routes the white label pages reuse open: the
    appointment being joined, ICE servers, My Records and Visit Notes GETs, Socket.IO.
  - `tests/whiteLabelScope.test.js` is a drift test. It fails if a new state-changing route in the guarded routers is
    neither blocked nor reviewed.
- **Serializers:** allow-list serializers (`services/whiteLabel/serializers.js`) build every response field by field.
  They never send payment, admin, source or doctor-contact data.
- **Rate limits:** 300 requests/min per patient on signed-in routes; 30/min for file links; 10 bookings/hour; per-address
  limits on session, refresh and public routes. The counters are in memory per process.
- **Outbound HTTP:** eligibility checks and webhooks go through `safeHttp`: https only, public addresses only
  (including IP literals and NAT64), no redirects.

**Frontend:**

- The pages only call `/api/white-label/*` and the allow-listed normal routes.
- Tokens live in the separate "whitelabel" bucket in `api.js`.
- Uploads, payments and profile editing are not in the UI.
- A visit type the partner has off is hidden on Home, and `/visit/new?type=<off type>` redirects to Home. The server
  also refuses it with `invalid_consultation_type`.

---

## 4. Patient flow

All patient routes are under `/white-label/:slug/` (`WhiteLabelApp.jsx`). The layout:

- On a phone or in a WebView the page is the phone screen itself, at full width.
- On a desktop it is a centred column, max 420px wide, on a light background.
- The top bar is in the brand colour; Home and the tab pages have a bell.
- The tab bar is **Home, Visits, Records, Notes**.

| Route | Screen |
|---|---|
| (boot) | "Opening virtual visit": a spinner and a checklist (hand-off, checking coverage, coverage confirmed), driven by the real sign-in. It holds 700 ms after ready. The error screen shows instead on failure. |
| `/` | **Home**: greeting, policy card, an active-visit card if one exists, **Get care** tiles (below), Footer "Virtual care by Humancare Connect", tab bar |
| `/visit/new?type=video\|house-call\|in-clinic` | **Booking**, 5 steps with a progress bar. A missing or unknown type means video. |
| `/visit/:id` | **My visit** (status). It redirects to `/complete/:id` when the visit is done. |
| `/visits` | **Visits** list: Upcoming, then Past visits |
| `/records` | Health records (the reused normal My Records page, restyled) |
| `/visit-notes/*` | Visit notes (the reused normal page, with viewer and PDF) |
| `/complete/:id` | **Visit complete**: doctor, care, links to prescription, certificate and visit note |
| `/call/:appointmentId` | The video call: the normal `VideoCall.jsx`, full screen, `exitMode="white-label"`. Leaving opens `/complete/:id`. |
| `/appointments`, `/book`, `/documents` | Old addresses; they redirect to `/visits`, `/visit/new` and `/records` |

### Home "Get care" tiles (since `9314c68d`)

| Tile | Text | Goes to |
|---|---|---|
| **Virtual visit** (full width, "New" badge) | "Video call with a doctor from home", "₹0 · Covered" | `/visit/new` |
| **House call** (only if `house-call` is in `session.partner.services`) | "A doctor visits you at home", "₹0 · Covered" | `/visit/new?type=house-call` |
| **Clinic visit** (only if `in-clinic` is in services) | "Visit a clinic near you", "₹0 · Covered" | `/visit/new?type=in-clinic` |

The **active-visit card** is the first confirmed visit, else the soonest pending one. Its text:

- "Request sent / Matching you with a licensed doctor"
- "Dr X assigned / Waiting for the doctor to confirm"
- "Dr X / <when> · tap to join" for a virtual visit, or "· tap for details" for the other types.

### How the visit type is carried

- `WlFlow` reads `?type=` once and makes the draft with `consultationType` set to it (`emptyDraft(type)`).
- There is **no type choice in the steps**; the step 3 type cards were removed in `9314c68d`.
- The top bar title on every step is the type label: "Virtual visit", "House call" or "Clinic visit".
- The type is sent as `consultationType` in the booking body.

### Booking steps

1. **Location**: "✓ Coverage verified", "Where are you right now?".
   - Collects country (a searchable list of every country), state/region and city.
   - For India the state is one of the 36 states and union territories; for any other country it is free text.
   - All three are required and **nothing is prefilled**: the token's `state`, `country` and `city` are ignored here.
2. **Need**: "What do you need help with?" and "Pick one. You won't need to choose a doctor."
   - An emergency box: "Call 112. Mental health support: Tele-MANAS 14416."
   - With the search box empty, the partner's specialty tiles show (each "₹0 · Covered").
   - Typing searches every specialty, category and condition of the main site (`data/searchIndex.js`, loaded on first
     keystroke), in groups. A pick sets `specialty` (the mapped specialty) and `reason` ("Consultation for").
   - Tapping a tile moves on.
3. **Where and when**, per type:
   - **Virtual visit:** heading "When would you like to meet?", subtitle "<specialty> · Video call with the doctor ·
     ₹0 · Covered by <Partner>", then "When?".
   - **House call:** heading "Where should the doctor come?", subtitle "... · The doctor visits you at home · ...",
     then **Home address \*** (required, 300 characters, placeholder "Flat, building, street, area, PIN"), then
     "When?". The address is **prefilled from the token's `address` claim** when sent.
   - **Clinic visit:** heading "When would you like to visit?", subtitle "... · Clinic near <city> · ...", the note "Our
     care team picks a clinic near <city> and confirms it with you.", then "When?". **No clinic list**; the patient
     never picks a clinic.
   - **"When?"** has the chips "As soon as possible" and "Pick a time".
     - Pick a time shows day chips (today plus 6 days) and the time slots of the partner window from `GET /slots`;
       full or passed slots are disabled.
     - ASAP shows a green note: "A care coordinator matches you with a doctor and confirms the time. We'll notify you
       here." The server stores the earliest free slot today or tomorrow, with `asap: true`.
4. **Patient**: "Who is this visit for?"
   - It is always the signed-in member; the "someone else" option was removed in `45bc47f4`.
   - Collects symptoms (required, 3 to 1000 characters).
   - One consent checkbox linking the Telehealth Informed Consent, Terms of Service, Privacy Policy and HIPAA Notice.
     The consent version is `wl-booking-consent-2026-12b`.
5. **Review**: "Check and confirm" and "A care coordinator will assign the best-suited doctor."
   - Rows: Patient, Care, Consultation for (if different), Visit, When, Your location, then Address (house call) or
     Clinic ("Near <city> · our care team confirms it with you"), then Your cost "₹0 · Covered by <Partner>".
   - A note "Covered by <Partner>. You pay ₹0 for this visit." and a **Request visit** button.
   - On success it goes to `/visit/:id` and posts `booking_sent`.
   - On error, `slot_unavailable`, `invalid_time` and `invalid_address` send the patient back to step 3; location codes
     send them back to step 1.
   - **This step is the subject of the cut-off item 5 in the last brief; see section 10.**

Not in the flow by decision: report upload at booking, booking for someone else, the 18+ consent, phone or chat visits,
pharmacy, and a patient "Cancel request" (no patient cancel exists for covered bookings).

### Status screen (`/visit/:id`) and Visits list

- **Timeline:**
  1. Request sent: specialty · type
  2. Care team matching a doctor: then "Dr X assigned, waiting for confirmation", then "Dr X confirmed"
  3. Your visit
- **Titles:** "Request received", then "Doctor assigned", then "Your doctor is ready".
- **When confirmed:**
  - A doctor card.
  - Virtual visit: a **Join video visit** button, the only Join in the app.
  - House call: "The doctor will visit you at **<address>** · <when>."
  - Clinic visit: "Please visit **<clinic name, address>** · <when>."
- **Before confirmation:** a note ("A care coordinator is matching you..." or "Waiting for Dr X to confirm...").
- **Visits list:** each card shows doctor or specialty, specialty · type label, a pill (Matching a doctor / Waiting for
  doctor / Confirmed / Completed), the time, and the place line (house call address, or the clinic once confirmed).
- **Clinic visibility:** the clinic name and address reach the patient **only when the appointment stage is confirmed
  or completed**. The server blanks them before that (`serializeAppointmentCard`).
- **Bell:** polled every 30 s (`/notifications`). New `assigned`, `confirmed`, `documents`, `rescheduled` or
  `completed` items show a toast while the page is open.

---

## 5. Admin flow

### Screens

| Screen | Where | White label parts |
|---|---|---|
| Super Admin → **White Label** (own menu entry, under Partner Companies) | `WhiteLabelCompaniesTab.jsx`, `WhiteLabelCompanyPanel.jsx` and `pages/admin/whiteLabel/*` | Settings form (section 3), keys panel (add/retire), test key pair and **test link** (staging), webhook panel (URL, events, rotate secret shown once, delivery log with Resend) |
| Admin **Appointments** list (non white label bookings only since the Partner Cases change) | `BookingsTable.jsx` | Covered bookings (no longer listed here) show "Covered (<Partner>)" instead of a fee, plus the type label for house call or clinic, the patient's place and an ASAP badge |
| Appointment details, Partner Cases list and detail (`/admin-dashboard/partner-cases`), the doctor's appointment view | | City, state, country and the ASAP badge |
| **Assign doctor** | `/admin-dashboard/appointments/:id/assign`, `AdminAssignDoctor.jsx` | Specialty select, Fee "Covered (<Partner>)" plus ASAP, Patient location, Type plus place, **Clinic field** |

### The assign-doctor screen

- **Ranked doctor list:** doctors are ranked by specialty, country, licence country, fit and name. Each row has an
  Assign or Reassign button.
- **Specialty:** a covered booking with no specialty shows a **Specialty** select of the partner's specialties. It is
  required (`specialty_required`; one the partner doesn't offer gives `specialty_invalid`).
- **Clinic field** (new in `9314c68d`, `AssignClinicField.jsx`): shown for a covered **clinic visit** that is not
  closed.
  - The text explains: "Clinic visit near <city>. The patient sees the clinic once the doctor confirms." It also shows
    the current clinic when there is one.
  - **Pick a listed clinic:** a city box (defaults to the patient's city) with Search, then a select of `ClinicListing`
    rows in that city: exact city match ignoring case, not `closed`, up to 100. It shows name and address only.
    Source: `GET /api/admin/bookings/:id/clinics?city=`.
  - **Type a clinic:** clinic name (150 characters) and address (300 characters); both are needed.
  - **Required when assigning:** without it the page shows "Choose the clinic for this clinic visit before selecting a
    doctor." and the server returns 400 `clinic_required`. A half-typed or unknown/closed clinic gives `clinic_invalid`.
  - **Not checked in a browser yet** (see section 10).
- **Alternate doctor:** for a booking that already has a doctor, `POST /api/admin/bookings/:id/alternate-doctor`.
  - It may also carry `clinic` to change the clinic; it is optional there.
  - The booking goes back to `assigned`, and the first change records the original doctor.
- **Go back to <original doctor>:** `revert-doctor`. It does not touch the clinic.
- **Saving the clinic:** the clinic is saved on `Appointment.visit`:
  - Listed clinic: `{ clinicId, clinicName, clinicAddress, city }`.
  - Typed clinic: `clinicId: null`.
- **Copying to the partner case:** after assign or alternate, `syncBooking(appointment, "assigned")` (in
  `services/whiteLabel/bookingSync.js`):
  - sets `PartnerCase.status` to `assigned` and `assignedDoctor`;
  - for a clinic visit, sets `location.clinicName` and `location.address` from the appointment;
  - adds the bell item ("Your request was sent to Dr X...");
  - queues the `appointment.assigned` webhook.

### Doctor and later events

| Event | Partner case status | Webhook |
|---|---|---|
| Doctor confirms (`confirmAppointment`) | `in-progress` | `appointment.confirmed` |
| Reschedule | `preferredDate` / `preferredTime` change | `appointment.rescheduled` |
| Complete | `completed` | `appointment.completed` |
| Cancel | `cancelled` | `appointment.cancelled` |

- Each event also adds a bell item.
- A case that is already `invoiced` is never moved.
- `syncBooking` never throws; failures are logged by appointment id only.

---

## 6. Data model and API

### Collections

| Collection | White label use |
|---|---|
| `Partner` | `whiteLabel` settings (section 3) |
| `User` | patient: `partner`, `externalId`, `contactEmail`, `whiteLabel { ... }`. Unique partial index `(partner, externalId)`. |
| `Appointment` | The covered booking. White label fields: `billing { type: "partner", partner, partnerCase }`, `consultationType` (`video`/`house-call`/`in-clinic`), `visit { address, clinicId, clinicName, clinicAddress, city }` (absent for video), `patientCountry`, `patientState`, `patientCity`, `asap`, `consent { telehealth, version, acceptedAt }`. The server forces `consultationPrice 0`, `paymentStatus "unpaid"`, `paymentGateway ""`, `status "pending"`, `doctorId null`. |
| `PartnerCase` | One per booking (`source: "white-label"`, `linkedAppointment`, `caseNumber`, `externalId`, `policyNumber`, `serviceType` teleconsultation/house-call/in-clinic, `preferredDate`/`preferredTime`, `asap`, `patient {...}`, `location { country, state, city, clinicName, address, ... }`, `status`, `statusHistory`, `messages`). Statuses: `submitted`, `assigned`, `in-progress`, `completed`, `invoiced`, `cancelled`. |
| `WhiteLabelSession` | refresh token hash, rotation, TTL |
| `WhiteLabelTokenUse` | used `jti`s, TTL |
| `WhiteLabelNotification` | bell items (`type`, `text`, `readAt`) |
| `WhiteLabelWebhookDelivery` | durable webhook queue and log, 90-day TTL |
| `ClinicListing` | existing, doctor-submitted clinic listings. Read only, for the admin clinic picker. These are not verified clinics. |

### Appointment status lifecycle (covered booking)

`pending` (no doctor) → `assigned` (admin assigns) → `confirmed` (doctor confirms) → `complete` (call or doctor
completes). `cancelled` can happen from any open state.

Notes:

- The enum also allows `upcoming`, `requested` and `completed`.
- The patient card maps statuses to stages:
  - `pending`: pending, upcoming, requested, assigned
  - `confirmed`: confirmed
  - `completed`: complete, completed
  - `cancelled`: cancelled
- Webhooks report `requested`, `assigned`, `confirmed`, `completed` or `cancelled`.

### Patient API (`/api/white-label`)

| Method and path | Auth | Request → response |
|---|---|---|
| `GET /partners/:slug/public` | none | branding for the sign-in and error screens |
| `POST /session` | none | `{ token }` → `{ accessToken, refreshToken, expiresIn, user, partner, policy, ... }` or 401/403 `{ code, msg }` |
| `POST /session/refresh` | refresh token | `{ refreshToken }` → new tokens |
| `POST /session/logout` | refresh token | ends the session |
| `GET /me` | WL | `user` (id, name, email, phone, dob, gender, country, city, state, address...), `partner` (slug, name, logoKey, primaryColor, `brand {main,dark,soft}`, `services`, `specialties`, `priceDisplay`, `booking`), `policy` |
| `GET /appointments/upcoming` | WL | open requests |
| `GET /booking/options` | WL | `{ listPrice, consentVersion, reasonMax, problemMax, problemMin, slotMinutes, consultationTypes, addressMax }`. **Unclear:** the frontend wrapper `fetchBookingOptions` still exists but no page calls it since `9314c68d`. |
| `GET /slots?date=YYYY-MM-DD&tz=Area/City` | WL | `{ date, slots: [{ time, available, reason? }] }` |
| `POST /appointments` | WL, 10/h | Body below → 201 `{ appointment: <card>, caseNumber }` |
| `GET /appointments?stage=` | WL | `{ counts, items: [<card>] }` |
| `GET /notifications`, `POST /notifications/read` | WL | bell |
| `GET /documents/uploads`, `GET /documents/uploads/:appointmentId/:fileId/url` | WL, 30/min | files from the patient's own calls, as 5-minute signed links |

`GET /clinics` was **removed** in `9314c68d`.

**Booking body** (built by `buildBookingBody` in `utils/whiteLabel/visitFlow.js`):

```json
{
  "specialty": "Pediatrics",
  "reason": "Child cough",
  "locationCountry": "India", "locationState": "Karnataka", "locationCity": "Bengaluru",
  "problem": "Cough since two days",
  "asap": false, "date": "2026-12-12", "time": "10:00 AM",
  "patientTimezone": "Asia/Kolkata",
  "consent": { "telehealth": true, "version": "wl-booking-consent-2026-12b" },
  "consultationType": "house-call",
  "address": "12 MG Road, Pune"
}
```

- `reason` is optional.
- `date` and `time` are sent only when `asap` is false.
- `address` is sent only for a house call.
- A `clinicId` sent for a clinic visit is ignored.

**Appointment card** (`serializeAppointmentCard`): `id`, `stage`, `step` (0/1/2), `specialty`, `reason`, `problem`,
`consultationType`, `visit { address, clinicName, clinicAddress, city }` or null, `locationCountry/State/City`, `asap`,
`date`, `time`, `startsAt`, `timezone`, `doctorName`, `bookedAt`.

### Admin API (shared `/api/admin/bookings`, admin token)

- `GET /:id`: the list row, including the `covered` block: `partnerName`, `specialty`, `specialties`,
  `consultationType`, `location`, `asap`, `visit { address, clinicId, clinicName, clinicAddress, city }`.
- `POST /:id/assign-doctor`: `{ doctorId, appointmentTime?, specialty?, clinic? }`. `clinic` is
  `{ clinicId }` or `{ clinicName, clinicAddress }`.
- `POST /:id/alternate-doctor`: `{ doctorId, clinic? }`.
- `POST /:id/revert-doctor`.
- `GET /:id/clinics?city=`: `{ city, items: [{ id, name, city, address }] }`. A non-clinic booking gives 400
  `not_clinic_visit`.

### Super Admin API (`/api/superadmin/white-label`)

`GET /options`, `GET` and `PUT /partners/:id`, `POST /partners/:id/keys`, `POST /partners/:id/keys/:kid/retire`,
`POST /partners/:id/test-keypair`, `POST /partners/:id/test-link`, `POST /partners/:id/webhook/rotate-secret`,
`GET /partners/:id/webhook/deliveries`, `POST /partners/:id/webhook/deliveries/:deliveryId/resend`.

### Webhooks

- **Events:** `booking.created`, `appointment.assigned`, `appointment.confirmed`, `appointment.rescheduled`,
  `appointment.cancelled`, `appointment.completed`, `documents.ready`.
- **Signing:** HMAC-SHA256 over `timestamp.body` (header `X-Humancare-Signature`), with an event id for de-duplication.
- **Sending:** 5 s timeout; retries after 1m, 5m, 30m, 2h and 12h, then marked failed.
- **Payload:** ids, case number, `externalId`, policy number, status, consultation type and timestamps. No health data.
  `documents.ready` lists only document types, filtered by the partner's `sharedDocuments`.
- The webhook payload carries **no** house call address and **no** clinic: `webhookService.js` has no address or
  clinic fields. The appointment block has `status`, `consultationType`, `scheduledAt`, `bookedAt` and `updatedAt`.
  The partner sees the clinic only on the Partner Case.

---

## 7. Design

### Design files

- `docs/design/white-label-ui-2026-12-11.html` is **the current reference**. It is a clickable phone prototype with a
  "Screens" list on the left: Home, Opening, 1 Location, 2 Need, 2 Need · search, 3 When · virtual, 3 House call,
  3 Clinic visit, 4 Symptoms, 5 Review, Status matching/assigned/confirmed, Toast, Bell, Video visit, Visit complete,
  Visits, Records, Notes.
  - It is **untracked**, and `docs/design/` must never be committed.
  - The original is at `D:\Humancare connect\wl-tools\design\white-label-ui-2026-12-11.html`.
- `docs/design/white-label-prototype.html` is the earlier reference named in `docs/white-label-new-ui.md`.
  It **is committed**: added in `63a0544b`. That goes against the owner's rule "never commit `docs/design/`"; ask the
  owner whether to remove it from git.

### Design system as built

- **CSS:**
  - `pages/whiteLabel/design.css`: rules copied from the prototype, all scoped under `.wlx`.
  - `pages/whiteLabel/wlx.css`: layout, extra pieces and the look of the reused record pages.
  - Admin assign styles use the `aad-` prefix; the Super Admin tab uses `sa-wl__`.
- **Fonts:** Sora for display text and headings (`--display`), Figtree for body text (`--body`). Both are self-hosted
  in `frontend/src/assets/fonts`. Base size is 16px/1.5.
- **Colours:**
  - Brand: `--b` main (default `#12467A`), `--bd` dark (`#0A2A4D`), `--bs` soft (`#E8F0FA`), from the partner settings.
  - Fixed: tile border `#e4e0ee`, muted text `#625b73`, green note background `#f2faf6`, border `#c9ebd9`, text
    `#14583d`, "New" badge `#16c79a` on `#04241b`, bell badge `#e5484d`.
- **Sizing:**
  - Column max 420px.
  - Top bar min height 54px.
  - Buttons: 52px high, radius 14px, 16px text, 14px top margin.
  - Tiles: radius 16px, 104px min height, 14px text.
  - Icons sit in 40px rounded squares.
  - Policy card: a gradient from `--b` to `--bd`, radius 18px.

### Known differences between the app and the design

Seen on 2026-12-11 by comparing screenshots in `D:\Humancare connect\wl-tools\screenshots-2026-12-11-types\`:

- **Sizes:** the prototype frame is 420px wide and some of its sizes are 1px larger than `design.css`:
  | Element | Prototype | App |
  |---|---|---|
  | Button text | 17px | 16px |
  | Button top margin | 16px | 14px |
  | Tile text | 15px | 14px |
  | Tile small text | 13px | 12px |
  | Note text | 14px | 13px |

  This makes the app slightly tighter: for example, less space above Continue on step 3. These values come from earlier
  approved commits and were left alone.
- **House call validation:** the prototype enables Continue with an empty house call address. The app keeps it
  disabled until an address is typed, on purpose (the brief says "required").
- **Sample data:** the prototype shows sample data (Acko, "Dr. Anjali Sharma", bell count 1). The app shows real data.

---

## 8. Recent work

### Partner Cases handles every white label booking (admin side)

Every white label consultation (video, house call, clinic visit) is handled from **Admin → Partner Cases**
(`/admin-dashboard/partner-cases`). The Appointments list holds normal (non white label) bookings only. The separate
House Call Requests and Clinic Visit Requests pages are deleted; their old addresses redirect to Partner Cases (so saved
bookmarks and older bell links still land somewhere useful). No data was changed or removed.

- **List:** visit type, specialty, city and ZIP, clinic (after assign), doctor, case status with the booking status, and an
  **Assign** button (**Open** once a doctor is assigned or the case is closed). The list never shows the street address.
- **Detail:** the same plus a Booking card with the full house call address (admin only).
- **Assign:** the button opens the existing assign page (`/admin-dashboard/appointments/<appointment id>/assign`,
  `AdminAssignDoctor.jsx`), so specialty, clinic and doctor use the same code and the case follows through `syncBooking`.
  Back returns to Partner Cases with the same status filter and page. No new video call code.
- **Data:** the admin case routes (`routes/adminPartnerCases.js`) read the linked appointment (specialty, visit type, status,
  date, time, doctor, ZIP, clinic; the detail adds `visit.address` and `visit.patientAddress`). Nothing is copied again; the
  partner and company serializers are untouched.
- **Bell and email links:** a white label booking opens `/admin-dashboard/partner-cases/<billing.partnerCase>`
  (`adminNotifications.bookingLink`, also used by the admin booking email).
- **Appointments scope:** `scopeFilters` (`utils/adminBookingList.js`) leaves white label bookings out of the video list and
  of its tab counts. The `partner` and `visitType` filters, `GET /api/admin/bookings/partners`, `GET /api/admin/bookings/:id`
  and every booking action stay, because the assign page needs them. The dashboard counts and Appointment entries still
  include white label bookings.

**Older cases (read-only check).** Cases and bookings made before the address and ZIP work may lack `linkedAppointment`,
`location.postalCode`, `visit.zip` or `visit.patientAddress`. The Partner Cases page shows "—" or "Not provided" for them
and never fails. To see how many there are, run `node scripts/countOldWhiteLabelCases.js` on UAT: it prints the database and
host first, refuses the production cluster, writes nothing and prints counts only. It was **not run** by the developer.

**DEPLOY NOTE (UAT).** The first two backend commits (case details, bell links) are safe to deploy on their own. The
remaining ones (Partner Cases page, assign and details back links, page removal, Appointments scope) **must be deployed
together, backend and frontend**. If the backend that hides white label bookings from Appointments goes out before the
frontend with the Assign button, or the old pages go while bookings are still listed there, admins lose sight of white
label bookings for a while. **Rollback:** frontend first, then the backend scope commit. No data to undo.


### Booking steps and patient address (Phase B)

The booking steps are Location, Symptoms, Need, When, Review (keys `location`, `who`, `need`, `mode`, `review`; the step
names sent to the host page are unchanged, only their order changed). A house call and a clinic visit ask for city, full
address and ZIP / PIN code (3 to 10 letters, digits, spaces or hyphens) on the Location step; video asks for country and
state, city optional. The address and ZIP are stored on `Appointment.visit.patientAddress` and `visit.zip` (a house call
also keeps `visit.address`), the ZIP on the case's `location.postalCode`; the patient's house address is no longer copied to
`location.address`. Older bookings have none of these: readers show "Not provided" to admins and nothing to the patient.
Admins see them on Partner Cases (the list shows city and ZIP; the case detail shows the full house address). The assigned doctor sees them for a house
call only (`utils/doctorVisibleVisit.js`). The company login never gets the address, ZIP or location (field-by-field DTO,
locked by a test).

**Rollout (UAT):** deploy the backend first (it accepts the old and new body while `WL_BOOKING_STRICT_ADDRESS` is off), then
the frontend, then check a video, a house call and a clinic booking and an admin clinic assignment, then set
`WL_BOOKING_STRICT_ADDRESS=true` once old open pages have expired (sessions last 8 hours; about two days is safe).
**Rollback:** the frontend first, then the flag off. Nothing else needs undoing: the new fields are additive.

The branch base is `4e90f5b3`. None of the 19 commits since it is on any remote: **everything is committed but not
pushed**, by rule. The last 15, newest first:

| Commit | Date | Plain English |
|---|---|---|
| `9314c68d` | 12-11 | Home has three tiles (Virtual visit, House call, Clinic visit; the last two only if enabled). The tile sets the visit type for the whole booking; the type cards on step 3 are gone; the top bar shows the type; step 3 follows the design per type. The patient no longer picks a clinic: the picker and `GET /clinics` were removed. The admin assign screen gets a Clinic field, saved on the appointment and partner case and shown to the patient after the doctor confirms. Video is now labelled "Virtual visit" everywhere in the patient pages. |
| `45bc47f4` | 12-11 | Location step (any country; India state list; all required; token state ignored). Need step searches the whole site's specialties, categories and conditions. The patient is always the signed-in member ("someone else" and the 18+ consent removed). No report upload at booking. Admin screens show place and ASAP. Health records restyled. |
| `aa3c2c89` | 12-11 | Docs only: the call token renewal (every 4 min once a peer is connected) and the two-party long-call check. |
| `63a0544b` | 12-11 | The new UI: replaced the sidebar dashboard with the phone-style "Virtual visit" design. Adds the opening checklist, 5 steps, status timeline, visit complete, tabs, bell and toast, brand colours, Figtree and Sora. The old dashboard components were removed. |
| `1c7e2184` | 12-11 | Partner brand colours (main/dark/soft). The booking took specialty, state, ASAP and "someone else" (the last was later removed). The token may carry `state`. Helpers with tests. |
| `5a4b6dab` | 12-11 | Regenerated `docs/booking-source-coverage.md`, which fixed a failing frontend test. |
| `05e2edb2` | 12-11 | The booking-source test now allows the white label booking service as a booking creator, and lint ignores `dist-ssr`. This fixed a failing backend test and lint noise. |
| `47f52c16` | 12-09 | Phase 6 security sweep: upload scope, call-file uploader check, required `wl` claim, per-patient rate limits. Also the iframe plan and the final report. |
| `c165c5a7` | 12-09 | Phase 5: signed webhooks with a durable MongoDB retry queue, Super Admin webhook panel, safeHttp IP-literal check. |
| `d6c2ba8c` | 12-09 | Phase 4.2: records and visit notes reuse the normal pages; file links; "Documents ready" bell; house call and clinic types (back then the patient picked a clinic). |
| `0495189f` | 12-09 | Part A: the patient email/push switch per partner (default off); card avatar; "Partner Cases" title fix. |
| `fc8cadf9` | 12-09 | Phase 4.1: joining the normal video call from the white label pages (`exitMode="white-label"`). |
| `bfa510bb` | 12-09 | Phase 3: covered booking (₹0, Appointment and PartnerCase), admin assign with specialty, bell. |
| `70a03617` | 12-09 | The page background covers the full height (old dashboard look). |
| `6ef37cf4` | 12-09 | The old UI: the white label pages looked like the web patient dashboard. Replaced by `63a0544b`. |

Older commits: `046215ae` and `13572d83` (Phase 2 shell), `1e681917` (Phase 1 fix), `89818cd9` (Phase 1).

**Uncommitted now:** only the untracked `docs/design/white-label-ui-2026-12-11.html` (never to be committed) and this
handoff file (not to be committed, by request).

**Committed although it should not be:** `docs/design/white-label-prototype.html` (in `63a0544b`). See
section 7.

---

## 9. Testing

| What | Command (from `connect-wl`) | Notes |
|---|---|---|
| Backend, white label only | `cd backend && node --test --test-concurrency=1 tests/whiteLabelRecords.test.js` (or another `tests/whiteLabel*.test.js`) | One file takes about 15 to 60 s. They use `mongodb-memory-server` (some need a replica set). |
| Backend, all | `cd backend && npm test` | About 5 minutes. **Overnight only.** |
| Backend integration | `cd backend && npm run test:integration` | Overnight only. On 12-09 every test reported, but the process never exited (killed at 90 min). The 3 `turnProvider.itest.js` tests failed because they load the real `backend/.env`. |
| Frontend unit | `cd frontend && node --test "src/**/*.test.mjs"` | Seconds. White label only: `node --test src/utils/whiteLabel/*.test.mjs src/pages/admin/appointments/assignPageLogic.test.mjs` (50 + 12 pass). |
| Lint | `cd frontend && npm run lint` (`eslint .`) or `npx eslint <files>` | The full repo has about 1,400 old errors outside white label files. Lint only touched files during the day. |
| SEO | `cd frontend && npm run check:seo` | |
| Build | `cd frontend && npm run build:local` | The prerender step needs `VITE_API_URL` (or `PRERENDER_API_URL`), or it fails (seen 12-09). |
| e2e | `cd e2e && npx playwright test` | It refuses to start while port 5000 is in use unless `E2E_BASE_URL` points at the running app (seen 12-09). |
| Long call | `node "D:/Humancare connect/wl-tools/wl-long-call.js" 20` | Two-party call for 20 min while the token renews. Passed 12-11 in a 9-minute version with `ACCESS_TOKEN_TTL=2m` (3 renewals). The 12-09 run failed only because the script then never joined a doctor. |

Slow or hanging tests:

- **`backend/tests/adminBookingActions.test.js` never exits.** All of its tests that ran passed, but the process was
  still running when killed at 240 s and at about 400 s.
  - The same happened with this branch's backend changes set aside (the committed code before `9314c68d`), so it is
    not caused by `9314c68d`.
  - The cause was not investigated. Run it with a timeout and read the per-test lines.
- **`whiteLabelScope.test.js`** failed while loading once, in a large batch run; alone it passes 32/32.
  - Possibly load-related. **Unclear.**
- **Known failures on the main branch** (not white label): `blogs.test.js`, `applyPreflight.test.js`, live-chat tests
  under full-suite load, and the old lint errors in `useAdminBookings.js`, `useSelection.js`, `MyRecords.jsx` and
  `VideoCall.jsx`.

---

## 10. Open items

1. **The brief was cut off at "5. Review step:"** with nothing after it. Item 5 and anything later are unknown and must
   be asked for. Meanwhile the Review step's Clinic row says "Near <city> · our care team confirms it with you", a
   placeholder until item 5 says otherwise.
2. **The admin Clinic field was not checked in a browser.** Backend tests and unit tests cover it. A manual check needs
   an admin login and a covered clinic-visit booking for partner `test`. Check:
   - listed clinic and typed clinic
   - the required error
   - Alternate doctor with a new clinic
   - the partner case showing the clinic
   - the patient seeing it only after the doctor confirms
3. **Overnight list owed for the new UI commits** (`1c7e2184` to `9314c68d`). The last full run (12-09) predates them.
   The list is in `docs/white-label-final-report.md` section 9.
4. **The partner guide is stale on `state`:**
   - `docs/white-label-partner-guide.md` says the Location step offers the token `state` first as "Current location".
     Since `45bc47f4` the booking ignores it and nothing is prefilled.
   - The guide mentions clinics only as the `in-clinic` consultation type in webhooks, so the clinic change needs no
     guide update.
   - **Unclear** whether other parts of the guide are behind the new UI; it was not reviewed line by line.
5. **`services` defaults to all three types** for every partner (Phase 1 decision). Untick house call and clinic per
   partner unless they offer them.
6. **Clinic data:** `ClinicListing` is doctor-submitted and unverified, so the admin may need to type clinics by hand.
7. **Clinic city match:** the city match is exact (ignoring case). "Bengaluru" will not match "Bangalore".
8. **Call chat file trust (normal app, not changed):** the socket `appointment-message` stores any `fileUrl`, and the
   normal `canAccessUpload` trusts chat messages. The white label file route checks the uploader; the normal one
   does not.
9. **Local TURN answers 401** (seen in the browser console). The call still connects through the fallback. Not
   investigated.
10. **Not built:** the iframe launch on `wl.humancareconnect.co` (plan only), a webhook "test ping", phone or chat
    visits, pharmacy, patient cancel. English only.
11. **Go-live** (from the final report):
    - run the overnight list
    - the owner reviews and merges into `uat` (their call)
    - set `WHITE_LABEL_ENV=staging` on UAT
    - Acko's public key, claims, settings and webhook
    - WebView test with Acko's build
    - production key, status `live`
    - watch the first real booking

Suggested next steps:

1. Get the rest of the brief (item 5 onward).
2. Check the admin Clinic field in a browser.
3. Update the partner guide.
4. Hand the overnight list to the owner.
5. Stop for approval.

---

## 11. Conventions and the owner's rules

### Rules from the owner (follow them exactly)

- **Branch:** work only on branch **`white-lable`** (spelled exactly so) in the worktree
  `D:\Humancare connect\connect-wl`.
  - No new branch, no push, no merge.
  - Commit locally, one commit per phase or brief, plus approved fix commits.
  - Check `git branch --show-current` before committing.
- **Old checkout:** the old checkout `D:\Humancare connect\connect` is on another branch (doctor-enroll). **Do not
  touch it** for white label work.
- **Never log** the partner JWT, the refresh token or health data. Errors log codes and ids only.
- **Never commit** `docs/design/`, `_backup_before_doctor_enroll_v2/` or `backend/.env`.
- **Daytime testing:** only quick checks during the day, about 5 to 10 minutes. No full backend or frontend suites. Long
  runs go in an "Overnight test list" handed to the owner.
- **Stop for approval:** stop after each phase or brief and wait for the owner to say go. Do not start the next part
  unprompted, unless the owner explicitly says to finish several parts in one go.
- **Overnight runs:** when the owner asks to run the overnight list, do not change code or fix anything. Record
  failures, write `summary.md` with known versus new failures, and stop.
- **Match the design:** match the design reference exactly unless a written rule says otherwise. Copy the design into
  `docs/design/` for reference only.
- **Restart the backend** after a backend edit (it runs with plain `node`).

### Wording rules (from the code and briefs)

- **"Virtual visit"**, never "Video visit", for the video type in patient pages (`VISIT_LABEL.video`). The other
  labels are "House call" and "Clinic visit". The admin side still uses "Video consultation"
  (`consultationTypeLabel`), unchanged.
- **Cost text:** "₹0 · Covered" on tiles, "₹0 · Covered by <Partner>" on review.
- **"Partner Cases"**, not "Partners Cases".
- **Names:** `whiteLabel` in code, `white-label` in URLs and files. Never "embed".
- **Plain language:** short sentences and everyday words, in UI text, comments, docs and commit messages.
- **Commits:** a short title plus a plain-English body, ending with the co-author line the environment gives.

### Coding style seen in the code

- Comments say what a block is for and why.
- Page logic lives in plain JS helpers (`utils/whiteLabel/*.js`, `assignPageLogic.js`) with `node:test` `.test.mjs`
  tests. React components stay thin.
- **Allow-list serializers:** never spread a database document into a response.
- **Shared code is changed only by additions:** a new optional prop or field, with the old behaviour unchanged when it
  is absent.
- **CSS:** page styles are scoped under `.wlx`; admin classes use `aad-` and `sa-wl__`; brand colours are the CSS
  variables `--b`, `--bd`, `--bs`.
- **Tests:**
  - Backend tests for white label use `tests/helpers/whiteLabelKit.js` (`kit.start`, `kit.makePartner`,
    `kit.signPartnerToken`, `kit.call`).
  - Each new rule gets a test, including what must stay hidden (for example, the clinic is hidden from the patient
    before the doctor confirms).
- **Errors** are `{ code, msg }` with stable snake_case codes, for example `clinic_required`, `invalid_address`,
  `not_white_label`.
- **Screenshots:** for full-page screenshots, size the viewport to the page height; Playwright `fullPage` draws fixed
  elements only on the first screen.
