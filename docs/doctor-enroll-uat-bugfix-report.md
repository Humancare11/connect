# Doctor enrollment: nine UAT bug fixes

Date: 2026-12-08. Branch: `doctor-enroll`. Not pushed.

## What changed

| # | Bug | Now |
|---|---|---|
| 1 | First and last name | Letters (any language) and spaces, 25 at most |
| 2 | Mobile country code | Starts on the US (+1); our own `/api/geo/country` picks the country for a doctor with no saved number or code. The wizard no longer calls `api.country.is` |
| 3 | State / Province | New field, mandatory where the country has states, hidden where it has none. Saved as the state code |
| 4 | City | Letters, spaces and `. ' -`, 25 at most |
| 5 | ZIP | India 6 digits; US 5 digits or `12345-6789`; elsewhere letters, digits, space and hyphen, 10 at most |
| 6 | Address | 200 at most |
| 7 | Languages | The list, the phone country list and the support popup scroll with the mouse wheel. Languages removed from the Professional step |
| 8 | Experience | 0 to 99, and no more than age minus 18 |
| 9 | Fonts | Only Satoshi and Inter. Text symbols replaced with small drawn icons |

Frontend and backend use the same rules. Signup's full-name rule is unchanged.

## Existing records

No data was migrated. A saved value that is sent back unchanged always passes, so old names, cities, ZIPs and addresses still load, save and submit.

- A **pending or rejected** doctor without a State must choose one before the next Continue or Submit. Their identity step shows as incomplete until then.
- **Approved** doctors are not blocked.

## Choices made while building

- Changing the country empties the State. It also empties the ZIP if it does not fit the new country, and says why.
- A ZIP or State is "unchanged" only while the country is. A direct API call that saves the new country first, then submits the old ZIP, would still be accepted. The wizard does not do this.
- The doctor profile and admin pages show state names, including in pending profile changes, and their dropdowns now read both codes and names.

## Not covered

- **Public doctor listings and search** still show the stored value, so a doctor can appear as "Chennai, TN". The old wizard already saved codes this way. Not changed.
- **Fonts:** native dropdown popups, date pickers and tooltips are drawn by the operating system. Names typed in scripts that Satoshi and Inter do not contain (such as Tamil) use a system font.
- **Phone lookup on UAT:** `/api/geo/country` needs the GeoIP file (`backend/data/dbip-city-lite.mmdb`). It is missing on this machine, so only the +1 default was tested in the browser. Without the file on UAT, everyone gets +1.
- The state display on the profile and admin pages was not checked in a browser.
- Browser checks were in desktop Chromium only.

## Test results

| Check | Result |
|---|---|
| Backend `npm test` | 3483 tests, 3477 pass, 2 fail as before this work (reserved blog slugs, search plan integrity) |
| Frontend node tests (every `*.test.mjs`, one file at a time) | The enrollment and visitor-country tests pass. 2 fail in areas this work did not edit: price markup on a Google Ads page, and an out-of-date `docs/booking-source-coverage.md` |
| Lint, wizard files | Clean |
| Lint, `DoctorProfile.jsx`, `AdminDoctorProfile.jsx`, `PhoneInputField.jsx` | Same problem counts as before this work |
| `build:local` (with `PRERENDER_SKIP_API=1`) | Passes |

Browser checks on the local app:

| Check | Result |
|---|---|
| Language list, mouse wheel | Reaches "Other"; the page does not move |
| Phone country list, mouse wheel | Scrolls to the end |
| State field | Shown for India and the US, hidden for Gibraltar |
| Phone default | +1 with the US selected; no request to `api.country.is` |
| Saved +44 and +1 numbers | Show the UK and the US |
| Fonts on all steps, support popup, clinic form and phone list | Every element computes to Satoshi or Inter, and all text was drawn with the site's own font files |

Only the local database was used. No emails or S3 uploads.

## `backend/package-lock.json` (reported, not fixed)

**It is out of sync, but only npm 10 notices.**

- `npm@10 ci` fails with `Missing: gcp-metadata@7.0.1 from lock file`.
- `npm 11.6.0` (this machine) accepts the same files.
- It fails the same way with the files from before the enrollment work added `libphonenumber-js`, so that change did not cause it.
- Likely cause: the MongoDB driver inside `mongoose` and `mongodb-memory-server-core` names `gcp-metadata ^7` as an optional peer, and the lock file has no version 7.
- Likely fix: run `npm install` with the same npm major version as the server, then commit the lock file.
