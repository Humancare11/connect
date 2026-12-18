# Admin "View Profile" redesign: report

Branch `doctor-enroll`. Nothing pushed. Design reference: `docs/design/admin-doctor-profile-design.html` (visual and content reference only; its runtime is not used).

## What changed

**Page** (`frontend/src/pages/admin/`)
- `AdminDoctorProfileView.jsx` (new): the read-only page: breadcrumb, navy header, Steps 1 to 5, "Earlier enrollment details (old form)", footer.
- `AdminDoctorProfile.css` (new, classes prefixed `adpv-`): the design's styling. Fonts are `"Satoshi", "Inter"` for headings and `"Inter"` for everything else, with no generic fallback. A small block keeps the old `adp-dp-*` rules that the edit form, the pending-change review and the delete-request card still use.
- `doctorProfileViewHelpers.js` (new, pure, unit tested): country/state names, dates, age, licence status, fee split, registration number vs NPI, earlier-details rules, step badges, header dates.
- `AdminDoctorProfile.jsx`: the old view branch (hero, progress bar, admin-actions panel, eight section cards, bottom bar) is replaced by the new view. Everything else is kept.
  - Kept: approve, reject, approve-delete, reject-delete handlers; refresh; toast; confirm dialog; loading/error states; `AdminEditForm` with its uploads; `ProfileChangeSummary` (pending profile-change review); the "Profile Delete Request" card; `SignedImage` / `SignedDocumentButton` (signed links); online/offline chip; ID chip.
  - Removed as superseded: the five-dot progress bar (replaced by the per-step Completed / Filled / Not filled chips), `DocItem`, the old status/request chip tables, "Created / Last updated" label helpers.
  - Moved: `getCountryName`, `getStateName`, `REFERRAL_LABELS`, `formatDateTime` now live in the helpers file.
  - After approve/reject/delete-reject/save the whole returned record replaces the page state (as before); the populated doctor account is kept if the response does not repeat it.
  - The page no longer starts from the copy of the record passed by the list page, so a full account number from the list can never sit in the page's state.

**Edit-form fixes**
- Admin Save no longer writes a made-up all-off weekly schedule: `availability` is sent only if the doctor already had one or the admin edited it.
- Gender options match the wizard (Female, Male, Other, Prefer not to say); a stored legacy value stays selectable. Qualification is a text field with suggestions, so "MBBS, MD" shows.
- Account number starts blank ("Leave blank to keep •••• 1234"); a blank value is never sent, and the server also ignores a blank one.

**Backend**
- `GET /api/admin/doctors/:id` and the approve / reject / delete-reject / admin-save responses no longer contain `accountNumber`. They return `accountNumberLast4` and `hasAccountNumber`. A doctor's pending-change diff and update snapshot are masked the same way.
- New `GET /api/admin/doctors/:id/payout-account`: superadmin only (admin and paymentadmin get 403), `Cache-Control: no-store`.
- `stepStatus` (five steps: mandatory flag and `completed` / `filled` / `not_filled`) from `computeStepStatus` in `utils/enrollmentSteps.js`.
- `clinicListing: { count, latest }` for the Step 3 box.
- `submittedAt` (set once) and `lastSubmittedAt` (every submit or resubmit) on `Enrollment`, written by `POST /api/doctor/enrollment` only for doctors who are not approved. A client cannot set them. Approved doctors' profile updates leave both alone.
- Older records without `submittedAt`: the admin "enrollment submitted" notification for that enrollment is used when it exists (read only, nothing is written back). Those notifications expire after 90 days, so older records show "—".

## Data mapping notes worth knowing
- **Registration number vs NPI.** The wizard keeps the registration number in `medicalRegistrationNumber` (copied to `medicalLicense`). The old form kept the NPI there and the licence number in `medicalLicense`. Step 2 shows the licence number for old records and the registration number for wizard records; "NPI number (US)" appears only in the earlier details and only when the old form's two values differ or the record is old.
- **Earlier details** show only when at least one old value exists. An all-off weekly schedule counts as no data (some saves wrote it).
- **Fee:** `consultantFees` is the patient price; 70/30 split from `utils/doctorFee.js`; 0 or missing shows "No fee entered".
- **Step status:** wizard records trust `stepsDone`; older records are judged from the data they hold. A started but incomplete mandatory step reads "Filled" in amber, not "Completed".
- Dates in the header and licence dates use the browser locale; licence expiry is compared by calendar day in UTC.

## Decisions taken (as you specified)
1 mask in the API; 2 blank account number kept; 3 reveal superadmin only, page not opened to paymentadmin; 4 submission dates stored; 5 step status in the backend; 6 no "(v2)"; 7 sections always open on phones; 8 clinic summary in the API.

## Tests run (local only)
- Backend, new `tests/adminDoctorProfileView.test.js`: 21 pass (step status, masking, reveal roles, blank account number, schedule untouched, dates written and not written, notification fallback, clinic summary). In-memory MongoDB, like the other backend tests.
- Backend related suites (v2 enrollment, approved doctors, admin notifications for decision / update / deletion, export, referral, field rules, incomplete profiles): 130 pass in total including the new file.
- Frontend helper tests `doctorProfileViewHelpers.test.mjs`: 14 pass.
- Browser tests `frontend/tests/e2e/adminDoctorProfile/` (`npm run test:e2e:doctor-profile`): 17 pass, real Chromium, real admin routes over the local MongoDB `hcc_local` (the harness refuses a non-local database, mails are replaced, S3 requests are refused, its records are removed afterwards; none were left behind).
- Lint on touched files: the new files are clean. `AdminDoctorProfile.jsx` still shows 1 error and 2 warnings that were already there (`SignedImage` sets state in an effect; `AdminPhotoUpload` effect dependency), untouched.
- `npm run build:local`: passes with `PRERENDER_SKIP_API=1`. Without it the prerender step stops, because it needs an API to fetch blog posts (unrelated to this work).

## Manual check list (done in a local browser at 1440, 375 and 320 px)
Wizard doctor (pending), old-form approved doctor, minimal doctor with expired licence, nearly empty record; header chips and dates; all five steps; earlier details (shown and hidden); Network tab: no full account number in any response; Reveal as superadmin and Hide, no Reveal for admin; signed links (access URL requested, 200); approve and reject from header and footer; delete-request approve and reject; pending profile-change card with masked numbers; refresh; back to list from breadcrumb and footer; edit form values and saves; no sideways scroll, sections open, buttons at least 40 px high on phones; one h1, labelled sections, named buttons, hidden icons, fonts only Satoshi and Inter.

## Things to know
- `recordActivity` is a deliberate no-op in this project, so the "audit entry" for a reveal reaches the server log only (`[audit] payout account revealed: enrollment=… by=… role=…`; never the number). If audit persistence is switched on later, the call is already in place.
- The admin doctor **list** endpoints (`getAllDoctors`) still return full account numbers; this work covers the single-doctor page only. Worth a follow-up.
- The edit form still does not edit the new wizard fields (registration country, licence expiry, available days/hours text, fee mode, payout country); that was not part of this request.
- Screenshots from the browser run are in the session scratch folder, not in the repository.
