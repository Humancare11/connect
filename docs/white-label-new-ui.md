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

## Screens and addresses (`/white-label/:slug/...`)
| Address | Screen |
|---|---|
| (boot) | Opening: spinner + checklist (hand-off, coverage check, coverage confirmed), driven by the real sign-in |
| `/` | Home: policy card, active visit card (pending / confirmed), Get care tiles, tab bar |
| `/visit/new` | Steps 1-5: Location, Need, Visit type + timing, Patient, Review |
| `/visit/:id` | My visit: timeline, doctor card, Join video visit (or the confirmed address / clinic) |
| `/call/:id` | The video visit (`pages/VideoCall.jsx`, `exitMode="white-label"`, unchanged); leaving opens `/complete/:id` |
| `/complete/:id` | Visit complete: doctor, care, links to prescription, certificate, visit note (view + PDF) |
| `/visits`, `/records`, `/visit-notes` | Tab pages (Visits list; the existing My Records and Visit Notes pages with their viewers and PDF download) |

Old addresses `/appointments`, `/book`, `/documents` redirect.

## Booking fields added (POST `/api/white-label/appointments`)
`specialty` (one of the partner's enabled specialties; also the appointment's specialty and, unless a `reason` is sent, its
`condition`), `locationState` (a state or union territory from the fixed list), `asap` (true = no date/time; the earliest free
slot today or tomorrow is stored and the booking is flagged `asap`), `forSomeone` `{ name, age, relation }`, `problem` (symptoms,
at least 3 characters). The partner's sign-in token may carry an optional `state`.

## Toast and bell
The page checks the bell feed (`/api/white-label/notifications`) every 30 seconds. A new `assigned`, `confirmed`, `documents`,
`rescheduled` or `completed` item that arrives while the page is open shows the design's push card at the top (tap opens the
visit). The first load only remembers what already exists. The bell panel is in the top bar of Home and the tab pages.

## Not built (by decision)
Phone visit and secure chat. Pharmacy chips. A patient "Cancel request": no patient cancel exists for covered (Rs 0,
partner-billed) bookings; the existing cancel routes are doctor/admin only, and the partner is told through webhooks.
