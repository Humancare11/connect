# Clinic listings redesign: report

Branch `doctor-enroll`. Nothing pushed. Designs: `docs/design/clinic-listings/` (visual and content reference only; their runtime is not used).

## Screens

**Admin list** (`frontend/src/pages/admin/ClinicListings.jsx`, `/admin-dashboard/clinic-listings`)
- Header, subtitle, **Export CSV** (the filtered list; spreadsheet formula guard on every cell).
- Count cards All / New / Contacted / Closed. They count within the search and the other filters, and a click filters by that status.
- Search (clinic name, contact name, email, doctor name or email; literal text, not a pattern), filters for status, clinic type, country and date (All time, last 7 / 30 / 90 days, or a custom from–to range).
- Table with only Clinic name, Contact name, Email, Country and **View**. **Possible duplicate ×N** appears when the same doctor sent the same clinic name more than once (case and spacing ignored, older records included).
- Previous / Next and "Showing x–y of N", 20 per page. The filters live in the page address, so Back from a listing returns to the same view.

**Admin detail** (new, `ClinicListingDetail.jsx`, `/admin-dashboard/clinic-listings/:id`, admin and superadmin like the list)
- Back link and breadcrumb; navy header with status, clinic type, name, city/state/country, submitted date and time, and **Open doctor profile** (the admin View Profile of the submitting doctor's enrollment).
- Cards: Clinic information (services as chips), Contact, Location, Additional information. Right column: Submitted by (name, email, specialty · city) and Status & notes (New / Contacted / Closed, internal note, **Save status**, "Last saved … by …").

**Doctor form** (`frontend/src/pages/doctors/enrollment/ClinicListingForm.jsx`)
- Sections Clinic information, Contact, Location, Additional information, and the "one listing per clinic" note.
- Country and State / Province dropdowns (country-state-city; state required where the country has states), City, ZIP / Postal code, Street address.
- Phone: country-code dropdown (follows the Country until changed by hand) and digits only.
- Services as chips: type and press Enter (or a comma); × removes; duplicates are ignored.
- Clinic type required. Inline errors on submit and when leaving a filled field. Clinic name and contact person drop characters that are not allowed while typing.
- Save draft on this device, FAQ and Back to doctor registration are kept.

## Validation (frontend and backend, same rules)
One rule block, identical in `backend/utils/clinicListing.js` and `frontend/src/pages/doctors/enrollment/clinicRules.js` (a backend test fails if they differ). It reuses the enrollment field rules (`doctorFieldRules.js`):

| Field | Rule |
|---|---|
| Clinic name | required, 2–100, letters (any script), numbers, spaces and `. , & ' -`, at least one letter |
| Clinic type | required, from the list |
| Services | 1–20 chips, each 2–60, letters, numbers, spaces and `. , & / ( ) + -` |
| Website | optional, http(s) only, up to 200 |
| Contact person | required, letters and spaces only, 2–50 |
| Email | required, valid, up to 100 |
| Phone | country code `+N` and digits only, checked per country (enrollment phone rule) |
| Country / State / City / ZIP / Street | enrollment rules: real country, state of that country (required where it has states), city, ZIP per country, address 200 without `< >` |
| Additional information | optional, up to 1000, no `< >` |

The UAT junk (`folower grow1234!@#$`, `1234567812345678912345678sdfgh`) is refused on both sides. Existing records are not changed: no migration. Everything is shown as text (no record content becomes markup), only plain emails become `mailto:` links and only http(s) sites become links.

## Duplicate submissions: what I chose and why
- **The likely cause on UAT.** The old form pre-filled itself from the doctor's latest listing, so pressing Submit again created a copy. Double clicks while the request was on its way did the same.
- **Frontend.**
  - The button is disabled while sending, and a click already in flight is ignored.
  - After a successful submit the form switches to **editing that listing** ("Save changes"), so pressing again updates it.
  - On reopening, the form opens the doctor's latest listing for editing. **List another clinic** starts a blank one.
- **Backend: one listing per clinic per doctor, permanently, not just for 10 minutes.** A second listing with the same clinic name (case and spacing ignored) is refused with 409, "You have already listed this clinic. Edit your existing listing instead…", plus the id of the existing listing. The form then shows **Edit your existing listing**, which opens it.
  - A time window would still let the same clinic be listed twice an hour later. The "one listing per clinic" rule in the design matches a permanent check.
  - Edits go through the new `PUT /api/doctor/clinic-listing/:id`. A doctor can only read or edit their own listing; someone else's answers 404. The admin's status and note are kept on edit.
- **Concurrent submits.** A unique index on doctor + normalised clinic name lets only one of several simultaneous submits through; tested with three at once. It is a partial index covering only listings that have the new key, so the duplicates already in the database never stop it from being built. Mongoose builds it when the server starts (autoIndex is on).
- **Older listings without the key** still count when checking for a duplicate.

## Backend
- `backend/models/ClinicListing.js`: new fields `countryIso`, `state`, `zip`, `street`, `phoneCode`, `serviceList`, `clinicNameKey`, `internalNote`, `statusUpdatedAt`, `statusUpdatedBy`, `doctorUpdatedAt`; the unique index above. New listings still fill the old `country` (name), `address` (one line), `services` (text) and `phone`, so older readers and the admin View Profile's clinic box keep working.
- `backend/routes/doctorAuth.js`: POST with duplicate refusal; GET latest (as before, now without the internal note); new GET one and PUT one (own listings only).
- `backend/routes/adminClinicListings.js` (new, mounted at `/api/admin/clinic-listings`, admin and superadmin):
  - `GET /` with `page`: `{ items, total, page, limit, counts, countries, clinicTypes }`. Filters: `q`, `status`, `clinicType`, `country`, `days` or `from`/`to`. Without `page` it returns the earlier array, unchanged for any older caller.
  - `GET /export.csv` with the same filters.
  - `GET /:id`: the listing, the submitting doctor and their enrollment.
  - `PATCH /:id`: `{ status, internalNote }`, validated, stores who and when, and writes an audit entry with the existing `recordActivity` pattern. That function is a no-op in this project.

## Tests
- **Backend.** New `tests/clinicListings.test.js`, 20 tests:
  - Validation of every field, the UAT junk, scripts, states and ZIPs per country.
  - Drift between the frontend and backend rule copies.
  - Duplicates: sequential, case and spacing variants, concurrent, and older records without the key.
  - Edit-own-only.
  - Admin roles: none, doctor, paymentadmin, employeeadmin and user refused; admin and superadmin allowed.
  - Counts, duplicate counts, pagination, search including by doctor, every filter, the legacy array, detail, status and note validation, CSV and its formula guard.
  - `tests/doctorEnrollmentV2.test.js` clinic tests moved to the new payload, with the same checks.
- **Backend `npm test`.** The only stable failures are the 2 pre-existing ones (`blogs.test.js` reserved slugs, `searchTaxonomy/applyPreflight.test.js`).
  - Two full runs also showed different timing failures each time, while the machine was heavily loaded (one file took nearly 10 minutes): `liveChatAgent`, `liveChatDailySweep`, `adminBookingActions`, `search/pr6SearchAi`. Each passes on its own (42, 133, 36 and 21 tests), and none touches the clinic code.
- **Frontend node tests.** New `clinicFormModel.test.mjs` and `clinicListingsView.test.mjs`. All `src/**/*.test.mjs`: 461 of 462 pass; the one failure is the pre-existing `pageIdentity.test.mjs`.
- **Browser.** New `npm run test:e2e:clinic-listings`, 10 of 10, real Chromium against the real admin and doctor routes over the local MongoDB `hcc_local`. Its records are removed afterwards and none were left.
  - **List:** header, counts, exactly five columns, duplicate badge, pagination, search by doctor, status card, type, country and date filters, CSV download.
  - **Detail:** all sections, doctor-profile link, status and note saved, junk and script text shown as text, no `javascript:` link, Back keeps the filters.
  - **Form:** sections, typing filters, chips, country to state and phone code, inline errors, triple click storing one listing, edit mode, duplicate offering the existing listing, edit mode after reload.
  - **Phone widths 375 and 320:** no sideways scroll, the table scrolls inside its box, rows stay compact, cards and columns stack.
  - **Fonts:** only "Satoshi, Inter" and "Inter".
  - **Accessibility:** labelled controls, named buttons, one h1.
  - Earlier suites still pass: `test:e2e:doctor-wizard` 8 of 8, `test:e2e:doctor-profile` 18 of 18.
- **Lint and build.** Lint on touched files is clean; `App.jsx` keeps its 2 old warnings. `npm run build:local` passes with `PRERENDER_SKIP_API=1`, as before.

## Notes
- **Phone layout fix.** At phone width, the View button wrapped inside its narrow column and made every row about 107px tall. It now stays on one line, and a browser test checks the row height.
- **Old drafts.** The old form's local draft key (`hc_clinic_draft_*`) is no longer read; the new form uses `hc_clinic_draft_v2_*`. A doctor with an unsent old-form draft on their device starts from their latest submitted listing instead.
- **Status visibility.** The doctor does not see the admin status or note.
