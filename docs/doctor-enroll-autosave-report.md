# Doctor enrollment autosave

Date: 2026-12-08. Branch: `doctor-enroll`. Not pushed.

## What the doctor sees

The enrollment wizard now saves on its own while the application has not been submitted. A line above the footer buttons says one of:

| Message | Meaning |
|---|---|
| Changes not saved yet | Waiting for the doctor to stop typing |
| Saving… | A save is on its way |
| All changes saved | The server has everything |
| Some fields need correcting | The other fields were saved; the bad ones were not |
| Not saved – Retry | Network or server problem; it also retries by itself |

After submission, and for approved or rejected doctors, nothing is autosaved and a short message says so. Save, Continue, Submit and the design are unchanged.

## When a field is saved

| Field | Saved |
|---|---|
| Text | 1.5 s after typing stops, or on leaving the field |
| Languages | 0.8 s after the last choice |
| Dropdowns, fee mode, uploaded files | At once |
| Payout details | Only on leaving the field or the step |

Only changed fields are sent, one request at a time. Clearing a field saves the blank.

## Your six decisions

1. No autosave once submitted, approved or rejected.
2. Blank values are saved.
3. Payout saves on blur only.
4. An optional step is marked done only when one of its main fields is filled (this also applies to the Save button).
5. Clinic listing is kept in the browser only. No new backend route.
6. The page-close warning appears only for unsaved payout changes.

## Closing the page with an expired login

A closing page cannot renew the login and try again. So the login is renewed in advance, when the doctor clicks into a field, returns to the tab or types, if it has under a minute left.

Tested in Chromium against a local backend with a 12-second login:

| Case | Result |
|---|---|
| Login valid, type, close at once | Saved |
| Login expired, click a field, type, close | Saved |
| Login expired while the cursor was already in the field, type, close about 0.4 s later | Saved |
| Login expired and the renewal could not finish (blocked in the test) | **Not saved at close.** Restored and saved on the next visit in the same browser |

So the last save is not guaranteed in every case. If the renewal has not finished when the page closes, the change reaches the server only when the doctor comes back on that browser. Payout details are never stored in the browser; the close warning covers them.

## Test results

| Check | Result |
|---|---|
| New frontend tests (`tests/doctorEnrollmentAutosave.test.mjs`) | 16 of 16 pass |
| Enrollment route tests, including 3 new ones | 22 of 22 pass |
| Full backend suite | 3469 of 3477 pass. 2 fail as before this work (reserved blog slugs, search plan integrity). In the full run a live chat follow-up test, a download-count test and the shutdown of the test database in the enrollment suite also failed; those three files, run again on their own, passed 69 of 69 |
| Lint, files changed here | Clean |
| Lint, whole frontend | Fails with 1467 problems, none in the files changed here |
| `build:local` (with `PRERENDER_SKIP_API=1`) | Passes |

Browser checks, all as expected: no request on page load; typing, clearing and reload; one good and one bad field together; offline then online; payout not sent while the cursor is in the field; close warning for unsaved payout and none after saving; submit while a save was still running; no requests for submitted, approved or rejected doctors; clinic draft after reload.

Only the local database was used. No emails were sent and no files were uploaded to S3 (the browser's upload and outside requests were intercepted). On startup the local backend made its usual S3 settings call with a fake key, which AWS refused.

## Limits

- "No autosave after submission" is enforced by the wizard. The server still accepts step saves for a pending application, because the Save button needs that. A second, stale tab could autosave once after submission.
- Renewing the login counts as activity, so it also resets the 30-minute inactivity timeout. It happens only when the doctor is using the form.
- The same account in two tabs or devices: the last save of a field wins.
- Optional steps already marked done on existing records change only when that step is next saved.
- Not tested: Firefox, Safari and phones. Phone browsers often skip the close warning.

## Files

- `frontend/src/pages/doctors/enrollment/autosave.js` (new)
- `frontend/src/pages/doctors/enrollment/formModel.js`
- `frontend/src/pages/doctors/enrollment/ClinicListingForm.jsx`
- `frontend/src/pages/doctors/DoctorEnrollments.jsx`
- `backend/utils/enrollmentSteps.js`, `backend/routes/doctorAuth.js`
- `frontend/tests/doctorEnrollmentAutosave.test.mjs` (new), `backend/tests/doctorEnrollmentV2.test.js`
