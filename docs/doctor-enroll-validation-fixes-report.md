# Doctor enrollment: validation and security fixes

Branch `doctor-enroll`, 8 December 2026. Committed locally, not pushed. No migration and no change to existing records. Payment and payout calculation code was not touched.

## Decisions for the owner

1. **Language list is short.** Only the wizard's 21 entries can be newly added. Malayalam, Kannada, Marathi, Gujarati and Punjabi are not among them. Languages already on a record stay accepted. The profile page still has a free-text box, so a new unlisted language there is refused.
2. **Fee caps.** USD, EUR, GBP, SGD 10,000; INR 500,000. For currencies older profiles already use I added AED and SAR 40,000, AUD and CAD 15,000, JPY 1,500,000. Please confirm all of them.
3. **Currency and gender options on the profile page.** It now offers only USD, EUR, GBP, INR, SGD and Female, Male, Other, Prefer not to say. AED, SAR, AUD, CAD, JPY, "Other" currency and "Non-binary" appear only on a record that already holds them.
4. **Export shows a leading apostrophe on phone numbers** (`'+91 …`). This follows from quoting every cell that starts with `+`.
5. **Names and cities** also accept combining marks (Hindi, Tamil and similar scripts) and the curly apostrophe `’`. This is slightly wider than the rule as written.

## What changed

| Item | Change |
|---|---|
| Shared rules | `backend/utils/doctorFieldRules.js` and `frontend/.../enrollment/fieldRules.js` have an identical rule section. A test fails if they differ. `libphonenumber-js` added to both packages. |
| Step save | Bad values answer 400 with `errors` per field and nothing is saved, for named and numeric steps. |
| Final submit | Every doctor who is not approved needs the identity and licence fields, with or without `onboardingVersion`. Approved doctors are checked only on the fields they change. |
| Document fields | A new value is accepted only as `{ key, uploadToken }` issued to that doctor, with the right file type. The stored value is always accepted. |
| Document links | Doctor and admin routes sign only `doctors/` and general upload-folder keys, and log a warning otherwise. |
| Uploads | Optional `purpose`: photo is an image up to 5 MB, document a PDF up to 10 MB. The real error reason is now shown. |
| Fees | Negative and over-cap fees are refused. The `/consultation-fee` route keeps accepting 0, as before. |
| Signup | Anchored email check and the name rule on both routes. The name box no longer strips characters. The register route no longer returns internal error text. |
| Clinic listing | Phone, contact person, and `<` `>` checks. The form already showed server errors per field. |
| Export | Formula guard. Same columns and order. |
| Wizard | Inline errors on Continue, Save, Submit and on leaving a typed field; phone length limit; date of birth range. A bad fee never shows "Saved". |

Also changed, not asked for: `DoctorProfile.jsx` sends the upload token, shows field errors and photo upload errors, and limits two dropdowns (decision 3). The footer buttons keep focus in the field, because a field error appearing on blur moved the button and swallowed the first click.

Files: `backend/routes/{doctorAuth,upload,adminDoctorExport}.js`, `backend/controllers/adminController.js`, `backend/utils/{doctorFieldRules,doctorDocuments,clinicListing}.js`, `frontend/src/pages/doctors/{DoctorEnrollments,DoctorLogin,DoctorProfile}.jsx`, `frontend/src/pages/doctors/enrollment/{fieldRules,formModel}.js`, `fields.jsx`, `frontend/src/utils/{directUpload,uploadTokens}.js`, both `package.json` and lock files, and tests.

## Test results

| Check | Result |
|---|---|
| `backend npm test` before | 3456 tests, 3450 pass, 2 fail |
| `backend npm test` after | 3474 tests, 3468 pass, 2 fail |
| The 2 failures (unchanged) | "reserved slugs cover every static single-segment route in App.jsx"; "plan integrity: current plan passes; tampering and stale sources fail" |
| `node --test` on `fieldRules.test.mjs` | 4 pass |
| ESLint on touched frontend files | Clean except 4 errors in `DoctorProfile.jsx` that are identical before this work |
| `npm run lint` (whole project) | Not run; touched files were linted directly |
| `npm run build:local` | Passes with `PRERENDER_SKIP_API=1`. Without it, prerender stops because `VITE_API_URL` is not set. |

Existing tests whose fixtures had to change because of the new rules: submits now include the mandatory fields, document values carry a token, one clinic phone got more digits, and the export expects the quoted phone.

### Browser check (local only)

Backend on `127.0.0.1` with MongoDB `hcc_local` (its only database connection), dummy mail and cloud credentials, email sync off. The browser blocked outside hosts and faked the S3 upload, and bypassed the content security policy so the page could call the local API. At startup and on photo preview the backend tried AWS with fake credentials and was rejected.

Confirmed: inline errors for bad input on all five steps, the 5 MB and 10 MB messages, a valid submission (201), clinic and signup name errors, and an approved doctor with a text date of birth saving a city change. Test doctors (`valfix.*@example.test`) remain in `hcc_local`.

## Behaviour to know about

- **Deploy backend and frontend together.** A tab still running the old frontend will get "Please upload the file again" for a new upload until it is refreshed.
- **Older records** (country stored as a name, text date of birth, one-letter first name, expired licence) still load. A doctor who is not approved must correct them at the next save or submit.
- **Non-approved doctors on the profile page:** it has no "country of registration" field, so a submit from there for an old record would be refused. I did not check whether such a doctor can reach that page; the wizard has the field.
- **Admin signed in in the same browser:** the upload is treated as the admin's, so no token is issued and the doctor is asked to upload again.

## Not done, and limits

- Upload size is checked against the size the browser declares; the direct S3 upload does not enforce it. `purpose` is optional, so a direct API caller can skip the size limit (file type is still checked when the field is saved).
- Upload tokens do not expire.
- Bad document keys already stored are not cleaned up. Keys outside the doctor folders are no longer signed, but a wrong key inside `doctors/` or the general folder cannot be told apart.
- Admin edit routes are not validated (not in scope).
- Other routes that return internal error text, such as login, were not touched.
