# White label: the new "Virtual visit" UI

Design references: `docs/design/white-label-embedded-prototype.html` (the phone screen) and
`docs/design/White label UI - desktop view (Acko theme).html` (the desktop layout; not committed). The white label pages
replace the earlier sidebar/dashboard look. The normal patient dashboard is unchanged.

## In short
- **Home has three tiles**: Virtual visit (always), House call and Clinic visit (only when switched on for the partner in
  Super Admin, White Label settings, Services). The tile tapped decides the type of the whole booking.
- **Location is asked, never filled in**: country, state or region, and city are all required on step 1. The `state` (and
  `country`, `city`) in the partner's sign-in token is saved with the customer but not used by the booking, because the
  customer may be somewhere else right now.
- **Clinic visits**: the patient does not pick a clinic. The admin picks it on the assign screen (Clinic field); the patient
  sees it after the doctor confirms.
- **Two layouts**: the phone layout, and from 900 pixels wide in a browser (never in an app WebView) the desktop layout with
  a top menu.

## Look
- The page is the phone screen itself: no phone frame, no fake status bar. Full width on a phone or in a WebView;
  in a browser window or iframe narrower than 900px it is a centred column about 420px wide on a light background.
  From 900px the desktop layout is shown instead (see "Desktop layout").
- Fonts Figtree + Sora, self-hosted (`frontend/src/assets/fonts`). CSS: `pages/whiteLabel/design.css` (rules copied from the
  prototype, scoped under `.wlx`) and `wlx.css` (page layout, extra pieces, the look of the reused record pages).
- Brand colours come from the partner (Super Admin, partner White Label settings): main `--b` (default `#12467A`), dark `--bd`
  (`#0A2A4D`), soft `--bs` (`#E8F0FA`). A missing dark/soft colour of a custom main colour is worked out from it
  (`brandColours` in `partnerConfig.js`). Only 6-digit hex values are accepted, on the server and in the page (`utils/whiteLabel/brand.js`).

## Desktop layout
**When:** in a browser window or iframe at least 900 pixels wide. Never inside a partner's app WebView (React Native,
Flutter, iOS): those always get the phone layout. Narrowing or widening the window switches layout on the spot, and a
booking in progress is kept.

**What the patient sees:**
- A white menu at the top: the partner's name, Home, Visits, Records, Notes, the bell and the patient's name. It replaces the
  bottom tab bar.
- Home: a greeting with the patient's first name, the policy card, the visit in progress beside it, the Get care tiles and
  the two most recent visits with an "All visits" button.
- Booking: a step bar (Location, Need, When, Symptoms, Review; finished steps can be clicked to go back), the step in a large
  card with Back and Continue, and on the right a summary that fills in as the patient goes (Patient, Location, Care, When,
  Address for a house call, Your cost). On the Need step the patient picks a tile and then presses Continue.
- Visit status: the timeline on the left; doctor, time, cost and buttons on the right.
- Visit complete: one card per document (prescription, certificate, visit note).
- Visits: a table. Records and Notes: the same pages as on the phone (same viewers and PDFs), shown as chips and rows.

**How it is built:** the same routes and data. Each screen checks `useDesktop()` (`wlShared.js`, rule in
`utils/whiteLabel/desktopLayout.js`) and shows its desktop version. Shared parts are in `WlDesk.jsx`; all styles are in
`wlx-desk.css`, under `.wlx.wlx-desk`. Colours come only from the partner's three brand colours. The font is Manrope
(self-hosted, `assets/fonts/manrope-latin.woff2`), used only on desktop; the phone layout keeps Sora and Figtree.

## Screens and addresses (`/white-label/:slug/...`)
| Address | Screen |
|---|---|
| (boot) | Opening: spinner + checklist (hand-off, coverage check, coverage confirmed), driven by the real sign-in |
| `/` | Home: policy card, active visit card (pending / confirmed), Get care tiles (Virtual visit always; House call and Clinic visit only when the partner has them in `services`), tab bar (top menu on desktop) |
| `/visit/new?type=` | Steps 1-5 for the tile tapped (`video` default, `house-call`, `in-clinic`): Location, Need, Where and when, Patient, Review. The top bar shows the type; a type the partner has off goes back to Home |
| `/visit/:id` | My visit: timeline, doctor card, Join video visit (or the confirmed address / clinic) |
| `/call/:id` | The video visit (`pages/VideoCall.jsx`, `exitMode="white-label"`, unchanged); leaving opens `/complete/:id` |
| `/complete/:id` | Visit complete: doctor, care, links to prescription, certificate, visit note (view + PDF) |
| `/visits`, `/records`, `/visit-notes` | Tab pages (Visits list; the existing My Records and Visit Notes pages with their viewers and PDF download) |

Old addresses `/appointments`, `/book`, `/documents` redirect.

## Booking fields (POST `/api/white-label/appointments`)
- `specialty`: the partner's tile, or the specialty mapped from a search result (any specialty, category or condition of the
  main site: a category maps to its first specialty, a condition to its own specialty). Free text, cleaned, up to 120
  characters; the admin can change it when assigning. `reason` ("Consultation for") is the picked condition or category name;
  without it the specialty is used.
- `locationCountry`, `locationState`, `locationCity`: all three required, nothing is pre-filled. For India the state must be
  one of the 36 states and union territories; for any other country it is free text. Saved on the Appointment
  (`patientCountry`, `patientState`, `patientCity`) and on the Partner Case (`location.country/state/city`). The `state` claim
  of the partner's sign-in token is still accepted and returned for the member but no longer used by the booking.
- `asap`: true = no date/time; the earliest free slot today or tomorrow is stored and the booking (and its case) is flagged.
- `problem`: symptoms, at least 3 characters. `consent`: `{ telehealth: true, version }` only.
- Removed: `forSomeone` (a visit is always for the signed-in member), `medicalReports` (no upload at booking) and the 18+ consent.
  "Files from your visits" lists only files shared in a video call.

Visit type (set by the Home tile, no choice on step 3):
- Virtual visit: step 3 asks only when.
- House call: step 3 asks for the home address (required, prefilled from the token's `address` claim) and when.
- Clinic visit: step 3 asks only when, with "Our care team picks a clinic near <city> and confirms it with you." The patient
  never picks a clinic; any `clinicId` sent is ignored and the old `GET /api/white-label/clinics` is gone. The appointment
  starts with `visit: { clinicName: "", clinicAddress: "", city: <patient city> }`.
- The admin assign screen of a covered clinic visit has a Clinic field: a listed clinic (ClinicListing in the patient's city,
  or another city searched; `GET /api/admin/bookings/:id/clinics`) or a typed name and address. It is required when
  assigning (`clinic_required`) and can be changed with Alternate doctor. It is saved on `Appointment.visit` and copied to
  the Partner Case (`location.clinicName`, `location.address`).
- The patient sees the clinic name and address (status screen and Visits list) only once the doctor has confirmed. Only a
  Virtual visit has "Join video visit"; a house call shows the address, a clinic visit the clinic.

Admin: the Appointments list, appointment details, assign screen, Partner Cases (list and detail) and the doctor's appointment
view show city, state and country, and an ASAP badge for "as soon as possible" bookings.

## Toast and bell
The page checks the bell feed (`/api/white-label/notifications`) every 30 seconds. A new `assigned`, `confirmed`, `documents`,
`rescheduled` or `completed` item that arrives while the page is open shows the design's push card at the top (tap opens the
visit). The first load only remembers what already exists. The bell panel is in the top bar of Home and the tab pages, and
in the top menu of the desktop layout (a drop-down, new items highlighted).

## Not built (by decision)
Phone visit and secure chat. Pharmacy chips. A patient "Cancel request": no patient cancel exists for covered (Rs 0,
partner-billed) bookings; the existing cancel routes are doctor/admin only, and the partner is told through webhooks.
