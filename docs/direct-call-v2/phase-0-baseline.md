# Direct call v2, Phase 0: baseline on uat 16eb28d5

Run Jan 1, 2027 on a Linux cloud machine: Node 22, MongoDB 8.2.6 (the version the backend tests download), Chromium
from the Playwright 1.63 image, backend and frontend started by `e2e/playwright.config.js` as usual, made-up secrets,
throwaway local database. Every later phase compares with this list: a failure below is not new; anything else is.

## Results

| Suite | Pass | Fail | Skipped | Time |
|---|---|---|---|---|
| Backend unit (`node --test --test-timeout=300000 "tests/**/*.test.js"`, as CI) | 4257 | 13 (+1 cancelled) | 4 | 9 min |
| Frontend unit (`npm test`) | 1368 | 1 (crash, passes alone) | 0 | 22 s |
| Frontend build (`npm run build`, `PRERENDER_SKIP_API=1`) | passes | | | 10 s |
| Backend integration (`npm run test:integration`) | 122 | 0 | 1 | 7 min |
| E2E, production flags (38 files, one at a time, 1 worker) | 228 | 4 | 50 | 83 min |
| E2E, UAT flags (same) | 251 | 2 | 29 | 88 min |

GitHub CI on the same commit (run 52914151030, Dec 31): backend tests failed (11 fail, 1 cancelled, same files as
below except live chat Trash); frontend tests, lint and build passed.

## Failures that exist today

Backend unit (file level):

| File | Also fails in CI on 16eb28d5 |
|---|---|
| `tests/doctorEnrollmentV2.test.js` (clinic listing, 2 tests) | yes |
| `tests/incompleteProfilesAdmin.test.js` (list, steps, poll cost) | yes |
| `tests/liveChatPriceMode.test.js` (USD visitor quick option) | yes |
| `tests/registerDraft.test.js` (invalid draftId / incomplete email) | yes |
| `tests/searchAnalytics/disabledNoSetup.test.js` (hangs until the 5 min limit) | yes |
| `tests/searchTaxonomy/applyPreflight.test.js` (plan integrity) | yes |
| `tests/liveChatTrash.test.js` (filter-based delete, trashed chats excluded; 2 tests) | no: passed in CI on Dec 31, fails 2 of 2 runs here on Jan 1 (date filter, probably the date) |

Frontend unit: `tests/liveChatFileBubble.test.mjs` crashed (SIGABRT) once in the full run; it passes alone.

E2E (each failure was run 3 more times alone, production flags):

| Test | Production | UAT | Alone |
|---|---|---|---|
| `call-report.spec.js` web <-> web: stats columns ... | fail | fail | 0 of 3 pass. The admin Appointments list has no Call column since 7ae8e3a3 (removed on purpose; the test change is waiting on a separate local branch) |
| `direct-signaling-gate.spec.js` G-retry: one rebuild per 10 s | fail | fail | 0 of 3 pass: no `manual_retry` line in the backend log after the Retry taps (old direct call; cause not checked) |
| `incall-permission-help.spec.js` `<usermedia>` present ... | fail | pass | 1 of 3 pass (flaky; the permission help banner stays visible) |
| `uat-call-u1-u7.spec.js` U2: camera allowed after "Don't Allow" (doctor joins first) | fail | pass | 3 of 3 pass (flaky; no inbound audio once) |

Skipped by design: tests behind flags that are off in that profile (for example blocked badge, wake lock, peer left
states, reconnect cap and stale signal guard are off in production), the pre-call gate tests (`VITE_RTC_PRECALL_BLOCK=0`
in both profiles), `mixed-client` (needs an older frontend), `recording-combined` (needs its own preload and ffmpeg),
the TURN tests (`E2E_TURN_DIR`: node-turn is not in the repository) and the token expiry tests (`ACCESS_TOKEN_TTL`).
Neither of the last two was installed or set for this baseline.

## The new Phase 0 checks on this commit

| Check | Result |
|---|---|
| Golden recording, production flags | recorded from 5 runs; 6 later check runs: 6 pass (after the comparison rules were settled) |
| Golden recording, UAT flags | recorded from 5 runs; 3 check runs: 2 pass, 1 found a camera/mic health report as the tab closed, now counted with the repeated events |
| Android-like app client (integration) | 7 of 7 pass |
| Freeze check | passes; fails when one line is added to `DirectVideoCall.jsx` |
| Adapter mapping contract | 6 pass, 3 todo until Phase 1 writes `directTransport.js` |
