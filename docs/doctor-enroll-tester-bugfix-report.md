# Doctor enrollment: tester bug fixes

Branch `doctor-enroll`. Nothing pushed. Covers the new enrollment wizard (`frontend/src/pages/doctors/DoctorEnrollments.jsx` and `enrollment/`) and the admin View Profile page.

## Fixes

| # | Bug | Fix |
|---|-----|-----|
| 1 | Digits and symbols could be typed in First name, Last name and Account holder name | The box filters every change and every paste: only letters (any script, accents and Indic combining marks included) and spaces stay. A paste is inserted at the cursor, filtered, then cut to the limit. First/last name keep `maxLength` 25; account holder gets its existing limit, 100. The server rules are unchanged (the account holder's server rule still allows `. ' -`; the box is stricter, as asked). |
| 2 | Changing Country did not change the phone code | Choosing a Country sets the mobile code to that country's dial code, through the phone widget's existing `forceCountryCode` option (so +1 US/Canada etc. resolve by country, not by digits). It stops once the doctor picks a code in the phone dropdown, and it never applies to a doctor who already saved a number with a code in an earlier visit. The US default and the IP lookup on first load are unchanged; a country chosen after the lookup wins. |
| 3 | "No file chosen" next to an uploaded certificate | Our own box replaces the native file input display: "Choose file" before, "Uploading <name>…" during, and after upload a tick, the file name and **Remove** inside the same box. The hidden input keeps `accept=".pdf"`; the PDF-only check, the 10 MB check, the upload token and the autosave are unchanged. |
| 4 | Qualification accepted digits and symbols | Allowed: letters, spaces and `. , ( ) - / &`, up to 100. Filtered while typing and on paste; the server refuses anything else with "Letters, spaces and . , ( ) - / & only, up to 100 characters". A value saved before this rule can still be sent back unchanged. |
| 5 | A fee could be saved without a currency (USD assumed) | When a fee is entered the Currency field is marked required and Continue, Save and Submit stop with "Please select a currency" under it. Autosave holds the fee back until a currency is chosen. The server refuses a fee without a currency in the same request (step save and submit); the record's USD schema default never counts as chosen. An approved doctor's profile update that changes only the fee is judged with the currency it sends. |
| 6 | Payout rules, random payout country | Still optional. Once any payout detail is entered, all four (country, account holder, bank, account number) are required: asterisks appear on all four, and Continue / Save show "… is required" under each missing one. The server enforces it on Save / Continue (a `final: true` flag the wizard now sends with those saves; autosave, which saves one field at a time on leaving it, is not blocked) and on submit. Payout country is pre-filled from the step 1 country when empty (and follows step 1 changes until payout details are started); a pre-filled country alone does not count as a started payout. The payout country select has `autoComplete="off"` and its own `name`. |
| 7 | Default 15-minute duration not seen by admin | On reaching the Availability step the default duration is autosaved right away; it was already part of Save, Continue and Submit. The admin View Profile shows it under Step 4 ("15 minutes"); a browser test checks this. |
| 8 | Languages list cut off at the bottom of the window | Reproduced in a browser at 1366×768 with the box at the window's bottom edge: the list ran off the screen. It now opens upward when there is more room above, and is never taller than the room on its side (still scrolls on its own, 120–230 px). |
| 9 | Licence details on the admin View Profile | Confirmed by a browser test: country of registration, council, registration number, expiry with Valid / Expired, and both certificates with Open PDF. |

Not changed, as asked: mobile number rules, ZIP rules, the free-text available days / hours, error-on-blur timing, the country vs phone mismatch behaviour.

### "Random" payout country: what I found
No code path picks a payout country: the field is only set from the saved record, by the doctor, or (now) by the step 1 pre-fill, and payout values are not kept in the local draft. The likely causes are the browser: Chrome's address autofill can fill a country `<select>`, and typing a letter while a focused `<select>` is closed silently picks the first country starting with that letter. `autoComplete="off"` and a non-address `name` address the first; the pre-fill makes the second much less likely to matter. If testers still see it, a screen recording of the steps before it happens would settle it.

## Files
- Shared rules (kept identical, checked by the existing test): `backend/utils/doctorFieldRules.js`, `frontend/src/pages/doctors/enrollment/fieldRules.js`: qualification rule and message, "Please select a currency", payout helpers (`payoutStarted`, `payoutMissing`, `PAYOUT_MESSAGES`).
- `backend/routes/doctorAuth.js`: payout completeness on final step saves and submit; fee checked with its currency for approved doctors' updates.
- `frontend/src/pages/doctors/DoctorEnrollments.jsx`: input filters, phone code following Country, payout pre-fill and required marks, duration autosave, currency check on Save, `final: true` on Save / Continue.
- `frontend/src/pages/doctors/enrollment/fields.jsx` and `DoctorEnrollments.css`: upload box, languages list placement.
- `frontend/src/pages/doctors/enrollment/formModel.js`: payout errors in `stepErrors`.
- New pure helpers: `enrollment/inputFilters.js`, `enrollment/listPlacement.js`.
- `frontend/src/components/PhoneInputField.jsx`: `onCountryChange` now says whether the doctor picked the code (`byUser`); nothing else changes for other callers.

## Tests
- Backend `tests/doctorEnrollTesterBugs.test.js` (new, 10 tests, in-memory MongoDB): qualification, currency, payout (autosave vs final vs submit, stored values, pre-filled country), unchanged name rules, duration.
- Backend `npm test`: 3514 tests, 3508 pass, 2 fail. Both failures are pre-existing and unrelated (`blogs.test.js`: reserved slugs vs App.jsx routes; `searchTaxonomy/applyPreflight.test.js`: plan integrity); they fail the same way with my changes stashed.
- Frontend node tests: new `inputFilters.test.mjs`, `listPlacement.test.mjs`, `formModel.tester.test.mjs` pass. All `src/**/*.test.mjs`: 451, 450 pass; the one failure (`pageIdentity.test.mjs`, public routes coverage) is pre-existing.
- Browser, real Chromium against the real routes over the local MongoDB `hcc_local` (no mail, uploads answered in the browser so nothing reaches S3, test records removed afterwards, none left):
  - `npm run test:e2e:doctor-wizard` (new): 8 of 8, one per fix 1–8.
  - `npm run test:e2e:doctor-profile`: 18 of 18, including the new duration / licence check (7 and 9).
- Lint on touched files: clean. `PhoneInputField.jsx` keeps its 5 old errors and 2 old warnings (none added).
- `npm run build:local` with `PRERENDER_SKIP_API=1`: passes (without it the prerender step needs a running API for blog posts, unrelated).
