# overnight-dec16 handover (2026-12-16)

Branch `overnight-dec16`, based on origin/uat f713c32d. Local test runs were done in a worktree of this branch.

## Done (all commits on this branch)
- Part B Call Report v3 (`b074df0a`), server flag `CALL_REPORT_V3`; optional offline DB-IP country/ASN files via `GEOIP_COUNTRY_DB_PATH` / `GEOIP_ASN_DB_PATH`.
- Part C CI fixes (`1b4fd092`, `7bae41c1`).
- Part D pre-call "camera fail" fix (`1d81e95f`): a slow permission prompt no longer records camera/mic as failed.
- Merge of `feat/incall-permission-help` (A0 + A) as `454b2f7e`; conflicts in frontend/.env.example and videocall.css were both additions, kept both.
- Test-stack fix: integration stack ignores a developer's second TURN region (RTC_TURN_URLS_2).

## Last test run (run 1, merged code)
- Frontend unit: 1223/1223 pass.
- Backend unit: 4067 tests, 4063 pass, 4 skipped, 0 fail (run with --test-concurrency=2).
- Backend integration: 104 tests; 3 turnProvider failures were a local .env artefact, fixed in tests/helpers/signalingStack.js (file passes 3/3; whole suite not rerun after).
- e2e full (production VITE_RTC_* flags + INCALL_PERMISSION_HELP=1, server CALL_REPORT_V3=1, DIRECT_STABLE_HANDSHAKE=1): 195 passed, 24 skipped, 11 failed (1.8 h).

## The 11 e2e failures
Pass with VITE_RTC_INCALL_PERMISSION_HELP=0 (8) - old-wording specs; they expect the old Retry button / "X's mic is off" line which the flag-on UI replaces on purpose. They need updating for the flag-on UI:
- direct-disconnect-reasons.spec.js:223 and :243
- direct-video-call-extra.spec.js:207 (d1), :236 (d1-host-first), :289 (d3), :858 (m1)
- video-call-media-denied.spec.js:30 and :71

(direct-disconnect-reasons passed when CALL_REPORT_V3 was off; check whether the v3 wording is what the spec trips on.)

Fail identically on plain uat f713c32d (3) - not caused by this work:
- direct-signaling-gate.spec.js:323 (G-retry: manual_retry not found in backend log)
- resilience-appointment.spec.js:182 (11c: Retry button keeps detaching, click never lands)
- tracker-block.spec.js:29 (livechatinc.com never attempted)

## Next steps (not done)
1. Update the 8 old-wording specs for the flag-on UI (or run them flag-off) and decide on the 3 baseline failures.
2. Full suite twice, both green.
3. Push tag backup/uat-before-dec16 on origin/uat, merge this branch into uat, rerun full suite on merged uat, push uat fast-forward. Never touch main.
4. Build the UAT zip with the production flags + VITE_RTC_INCALL_PERMISSION_HELP=1 (TURN url/user/credential empty on the command line); report SHA-256 and flag check.

## Running e2e
Run from e2e/. Do not run e2e and frontend unit tests together (vite HMR port 24678). Ports 5000/5173/27018 must be free. A full run takes about 1.8 h; use --workers=1 for reruns of single specs.
