# Doctor enrollment v2: build report

Branch `doctor-enroll`. Nothing pushed or merged. No file, route, component or schema field was removed, and no migration was written. Payment and payout calculation code was not touched.

## Read first

**The database-backed manual test was not run.** `backend/.env` points at a shared database, so the backend was never started and nothing was written to it. The skipped tests are listed below. Run them against a private database before release.

Decisions needed from the business:

1. **70/30 shown, 25% charged.** The wizard and FAQ say 70% doctor / 30% Humancare Connect. The backend uses `PLATFORM_RATE = 0.25` (75/25) in `controllers/adminController.js` and `utils/bookingEntry.js`.
2. **Should the doctor's fee drive the patient price?** The wizard saves `consultantFees` (patient-facing), which approved-doctor listings return as the price. The old wizard had the fee field hidden on request (2026-11-24); the new design brings it back.
3. **The payout privacy sentence is stronger than the system.** The required text says payout details are "only visible to you and our finance team". Today the admin doctor profile shows bank name and account number to admins, with no finance-only restriction, and the fields are stored as plain strings. Fix the access rules or change the sentence before release.
4. **Security and privacy copy** ("industry-standard security practices") still needs someone to confirm it.

## Tests

| Check | Result |
|---|---|
| `backend npm test` before changes | 3445 tests: 3439 pass, 2 fail, 4 skipped |
| `backend npm test` after changes | 3456 tests: 3450 pass, 2 fail, 4 skipped |
| The 2 failures (both existed before) | "reserved slugs cover every static single-segment route in App.jsx", "plan integrity: current plan passes; tampering and stale sources fail" |
| New `tests/doctorEnrollmentV2.test.js` | 11 pass |
| `adminNav.test.mjs` | 4 pass (expected menu updated for Clinic Listings) |
| `frontend npm run lint` | 1466 problems (1387 errors, 79 warnings) across the repo. No new errors in modified files: `DoctorEnrollments.jsx` 9 → 0, `AdminDoctorProfile.jsx` 2 → 2, others 0 → 0. New files clean. The kept copy `DoctorEnrollments.v1.jsx` carries the old file's 9 errors. |
| `frontend npm run build:local` | Passes with `PRERENDER_SKIP_API=1`. Without it, prerender stops because `VITE_API_URL` is empty and no API was running, so blog and doctor profile pages were not prerendered. SEO check passed with 2 warnings. |
| UI check with a mocked API | 42 of 42 pass |

`npm test` was run with `MONGO_URI` set to a dead local address; the tests use in-memory MongoDB.

### What the mocked UI check covers, and what it does not

The built frontend was served as static files, every `/api` call was answered by a stand-in inside the browser, and all other hosts were blocked. It covered: saving and reloading each step, inline errors on steps 1, 2 and 7, fee preview (patient 100 → 70.00 / 30.00; doctor 70 → 100.00), no payout values in `localStorage`, support and clinic request payloads, submit → Pending, rejected → Edit & Resubmit, column layout at five widths, scroll to top on step change, and the three admin pages with sample data.

It does **not** show that the real backend, database, S3 upload, email or login behave correctly together.

## Skipped tests (need the database)

- Sign up a new test doctor with a test email.
- Walk steps 1–7 against the real API and confirm data reloads from the database.
- Real profile photo and PDF upload to S3, and the signed photo preview.
- Submit after steps 1–2 and confirm the doctor appears in admin Manage Doctors; approve and reject them.
- Submit a clinic listing and see it in admin Clinic Listings.
- Submit a support request and see it in admin Support Tickets (this also sends the admin email).
- Log in as an existing approved doctor and confirm `DoctorProfile` loads and saves. An automated test covers the server's staging of an approved doctor's edit, not the page.
- Open an old (v1) draft and an old submitted record with real data.

## Files changed

Backend
- `models/Enrollment.js`, `models/Ticket.js` (adds category `onboarding`), `models/ClinicListing.js` (new)
- `utils/enrollmentSteps.js`, `utils/clinicListing.js` (new)
- `routes/doctorAuth.js`, `routes/admin.js`, `controllers/adminController.js` (progress count for v2 only)
- `tests/doctorEnrollmentV2.test.js` (new)

Frontend
- `pages/doctors/DoctorEnrollments.jsx` (rewritten), `DoctorEnrollments.css` (new)
- `pages/doctors/enrollment/`: `content.js`, `formModel.js`, `fields.jsx`, `ClinicListingForm.jsx`, `SupportModal.jsx` (new)
- `pages/doctors/DoctorEnrollments.v1.jsx` (unchanged copy of the old wizard)
- `utils/doctorFee.js` (new, holds `DOCTOR_SHARE = 0.7`)
- `pages/admin/ClinicListings.jsx` (new), `ManageDoctors.jsx`, `AdminDoctorProfile.jsx`, `SupportTickets.jsx`, `adminNav.js`, `adminNav.test.mjs`
- `App.jsx` (one admin route)

## New fields

`Enrollment`: `registrationCountry`, `licenseExpiryDate`, `consultationDuration`, `availableDaysText`, `availableHoursText`, `feeInputMode`, `payoutCountry`, `onboardingVersion` (default 1), `stepsDone.{identity,licence,professional,availability,payout}`. `referralSource` gains `referral`, `online_search`, `social_media`, `colleague`.

New collection `ClinicListing`. New routes: `POST` and `GET /api/doctor/clinic-listing`, `GET /api/admin/clinic-listings`.

## Decisions taken

Needed for things to keep working
- **Approve button.** Both admin pages offered it only at 4 or 5 completed steps, so a doctor who submitted just the two mandatory steps could not be approved. Submitted v2 applications now show it.
- **Ticket category** `onboarding` was added; the support form would otherwise fail.
- **Approved doctors** are not re-checked against the v2 required fields, so `DoctorProfile` saves keep working.

Protecting existing data
- If an old record holds a licence number different from its registration number (US records), `medicalLicense` is kept and not overwritten with the new number.
- An old referral answer (Google, Indeed and so on) or an unlisted currency or gender stays selectable for the record that has it. Stored gender "Others" shows as "Other".

Behaviour
- `stepsDone` for optional steps becomes true on any save of that step, as specified. The wizard's own "Completed" badges require real data, so the admin count can be higher than the doctor's.
- Approved and rejected records do not accept step saves (unchanged server rule). The wizard says so; a rejected doctor's changes are sent on resubmit. After a refresh, unsent payout edits are lost.
- Step 7 "Save draft" is stored in the browser (`hc_clinic_draft_<doctorId>`); there is no server draft for clinic listings.
- The clinic listing uses the contact form's rate limiter, which counts per submitted email, not per doctor.
- If no currency is chosen, the database default (USD) applies.
- A submitted but undecided application shows "Edit Application", and an approved one "Go to Dashboard", as before.
- The new wizard no longer calls `PATCH /enrollment/progress`; step saves record progress.

Copy and design differences from the prototype
- Removed internal notes and placeholders: the "1–3 business days" tip, "(Publish only after verifying…)", the prototype footer, and "(demo only)".
- Reworded two FAQ answers that were notes to developers ("How is my information kept secure?", "How long does verification take?") and the clinic-listing answer, as instructed.
- Kept as drawn although they look wrong: step 1's button says "Continue to Professional Info →" but goes to Medical Licence; "Primary specialty *" is starred on an optional step.
- Step 6 "← Back" goes to step 5 (the prototype goes to 4).
- Date fields, country lists, language multi-select and file inputs use real controls in the prototype's style. Documents are PDF only, as before.

## Not done

- The admin doctor profile's progress bar still uses the old step names (only the new section was added there, as instructed).
- The admin profile's edit form does not edit the new fields.
- Clinic listing status (`new` / `contacted` / `closed`) cannot be changed from the admin page; it is read only.

## Candidates for deletion (owner will decide)

- `frontend/src/pages/doctors/DoctorEnrollments.v1.jsx`
- Numeric step 1–4 allowlists in `routes/doctorAuth.js`, once no old browser tabs remain
- `PATCH /api/doctor/enrollment/progress`, for the same reason
- `backend/routes/doctorRoutes.js`, `backend/controllers/doctorController.js`, `*-old.js` files

## Screenshots (not committed)

In `docs/design/screenshots/`:
- `new-step{1..7}-{1440,1024,900,768,390}.png` and matching `prototype-step{1..7}-{width}.png`
- `step1-errors-1440.png`, `support-modal-1440.png`, `status-pending-1440.png`
- `admin-manage-doctors-1440.png`, `admin-clinic-listings-1440.png`, `admin-doctor-profile-1440.png`

The flag icon in the phone field appears broken in the screenshots because external hosts were blocked.

`docs/design/` (the task file and prototype) and `_backup_before_doctor_enroll_v2/` were left untracked.
