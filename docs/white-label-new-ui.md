# White label: the new "Virtual visit" UI

Design reference: `docs/design/white-label-embedded-prototype.html` (the phone screen). The white label pages replace the
earlier sidebar/dashboard look. The normal patient dashboard is unchanged.

## Look
- The page is the phone screen itself: no phone frame, no fake status bar. Full width on a phone or in a WebView;
  on a desktop browser or iframe it is a centred column about 420px wide on a light background.
- Fonts Figtree + Sora, self-hosted (`frontend/src/assets/fonts`). CSS: `pages/whiteLabel/design.css` (rules copied from the
  prototype, scoped under `.wlx`) and `wlx.css` (page layout, extra pieces, the look of the reused record pages).
- Brand colours come from the partner (Super Admin, partner White Label settings): main `--b` (default `#12467A`), dark `--bd`
  (`#0A2A4D`), soft `--bs` (`#E8F0FA`). A missing dark/soft colour of a custom main colour is worked out from it
  (`brandColours` in `partnerConfig.js`). Only 6-digit hex values are accepted, on the server and in the page (`utils/whiteLabel/brand.js`).

## Desktop layout
Design reference: `docs/design/White label UI - desktop view (Acko theme).html` (not committed).
- Used only in a browser window at least 900px wide and never in an app WebView (React Native, Flutter, iOS); a website
  iframe that wide gets it too (`isDesktopLayout` in `utils/whiteLabel/desktopLayout.js`, `useDesktop` in `wlShared.js`).
  Below 900px, and in every WebView, the phone screen above is shown unchanged. The page follows the window as it is resized;
  a booking in progress is kept.
- The same routes and screens: each screen renders its desktop layout when `useDesktop()` is true. Shared pieces in
  `WlDesk.jsx` (top menu that replaces the tab bar, page container, visits table); CSS in `wlx-desk.css`, every rule under
  `.wlx.wlx-desk`. Manrope (self-hosted, `assets/fonts/manrope-latin.woff2`, OFL) is used only by the desktop layout.
- Colours come only from `--b`, `--bd`, `--bs`; the policy card gradient and the light tints are `color-mix()` shades of them.
- Home: greeting, policy card (number, valid till, You pay ₹0), the active visit beside it, Get care tiles (as on the phone,
  gated by `services`), Recent visits (two rows) with All visits. Booking: step bar (finished steps are clickable), the step in
  a form card with Back / Continue, and a live summary (Patient, Location, Care, When, Address for a house call, Your cost;
  an empty value reads "Not yet"). On the Need step a tile is chosen and Continue moves on. Status: timeline left, doctor,
  When, Cost and buttons right. Visit complete: a card per document. Visits: a table. Records and Notes: the reused pages
  with chips and table rows.

## Screens and addresses (`/white-label/:slug/...`)
| Address | Screen |
|---|---|
| (boot) | Opening: spinner + checklist (hand-off, coverage check, coverage confirmed), driven by the real sign-in |
| `/` | Home: policy card, active visit card (pending / confirmed), Get care tiles (Virtual visit; House call and Clinic visit only when the partner has them in `services`), tab bar |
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
visit). The first load only remembers what already exists. The bell panel is in the top bar of Home and the tab pages.

## Not built (by decision)
Phone visit and secure chat. Pharmacy chips. A patient "Cancel request": no patient cancel exists for covered (Rs 0,
partner-billed) bookings; the existing cancel routes are doctor/admin only, and the partner is told through webhooks.
