# Direct call v2, Phase 0: the safety net

Phase 0 changes no app code. It adds the checks every later phase must pass, and a baseline of how today's code
does on them. Branch point: uat `16eb28d5` (Dec 31, 2026).

## The checks

| Check | File | Runs in CI | What it protects |
|---|---|---|---|
| Golden recording of an appointment call | `e2e/tests/appointment-golden-recording.spec.js`, golden files in `e2e/golden/` | No (opt-in e2e) | Appointment calls in the browser: every Socket.IO event each side sends and receives during join, offer, mute, camera, chat, refresh, Retry, leave, rejoin and tab close; payload shapes, order and timer gaps |
| Android-like app client | `backend/tests/integration/appointmentAppClient.itest.js` | No (integration) | Appointment events exactly as the installed app sends and receives them, app as patient and as doctor: join without ack or capabilities, offers without `offerId`, `camera-state`, chat, ICE restart, rebuild, leave, drop + grace, comeback, duplicate session |
| Freeze check | `backend/tests/directCallFreeze.test.js`, fingerprints in `backend/tests/fixtures/directCallFreeze.json` | Yes (backend tests) | The old direct call: `DirectVideoCall.jsx` and its CSS, its route in `App.jsx`, the direct room controller and router, every existing direct socket handler and direct-room function in `server.js` |
| Adapter mapping contract | `frontend/tests/directCallV2Mapping.test.mjs` | Yes (frontend unit) | The event mapping for `directTransport.js`: every event `VideoCall.jsx` uses is decided, every direct event exists on today's server (or is one of the 3 new ones), nothing unknown. The adapter's own checks are `todo` until Phase 1 writes it |

### Golden recording

The backend is started with a preload that writes every Socket.IO event it receives or sends to a file
(`e2e/helpers/socket-recorder-preload.cjs`; tokens, PINs and passwords are written as `<redacted>`). It only
observes; without `E2E_SOCKET_LOG` it does nothing. Because it sits on the server, the recording is the same
whether the browser used polling or WebSocket.

`e2e/helpers/socketGolden.js` turns a run into: per step and per role, the list of messages (direction, event,
payload shape), the order both runs agree on, and timer gaps (first offer after `peer-joined`, `call-stats`
interval, `peer-socket-down` after a drop, first rebuild signal after Retry, `participant-left` after leave and
after the 30 s grace). ICE candidates, stats samples, telemetry, pings and camera/mic health reports are checked
once for the whole call (their count depends on the machine).

A run fails on: a new event or payload shape in a step, a missing one, a changed order of what one side sends (or
of what the server sends it), or a timer outside its recorded range plus 20% (at least 1.5 s). Messages today's code
sends only in some runs (a short "camera/mic blocked" `media-state` while one side rebuilds its connection) are
recorded as optional. Each golden file was merged from 5 runs of uat `16eb28d5`.

Compare (from `e2e/`, with the local stack's usual environment):

```bash
E2E_SOCKET_LOG=$PWD/test-results/socket-log.jsonl \
NODE_OPTIONS="--require $PWD/helpers/socket-recorder-preload.cjs" \
E2E_GOLDEN_PROFILE=production \
npx playwright test tests/appointment-golden-recording.spec.js
```

`E2E_GOLDEN_PROFILE=uat` compares with the UAT golden file; start the stack with the UAT flags for that.
`E2E_GOLDEN_UPDATE=1` records a new golden file, `E2E_GOLDEN_UPDATE=merge` widens it with another run of the
same code. Only re-record on approval: the whole point is that later phases match today's file.

### Freeze check

Refreshing the fingerprints defeats the check, so only with an approved change to the old direct call:

```bash
cd backend && DIRECT_CALL_FREEZE_UPDATE=1 node --test tests/directCallFreeze.test.js
```

New files, handlers and functions are allowed (the new `direct-v2-*` handlers, `services/directCallV2/`); only
what exists today is frozen.

## Flags used for the baseline

Production frontend: `VITE_RTC_STUN_URLS=stun:stun.l.google.com:19302 VITE_RTC_DOCTOR_ICE_RESTART=false
VITE_RTC_FAST_RECONNECT=1 VITE_RTC_PRECALL_BLOCK=0 VITE_RTC_GLARE_FIX=1 VITE_RTC_STATS_GATE=1
VITE_RTC_RETRY_REJOIN=1 VITE_RTC_MEDIA_HEALTH=1 VITE_RTC_RESTART_NOTICE=1 VITE_RTC_ADAPTIVE_VIDEO=1
VITE_RTC_VIDEO_PAUSE=1 VITE_RTC_INCALL_PERMISSION_HELP=1 VITE_LIVECHAT_ENABLED=true`.
Production backend: `RTC_FIRST_JOIN_FIX=1 CALL_REPORT_PROBLEMS_V2=1 RTC_RESTART_NOTICE=1 CALL_REPORT_V3=1
DIRECT_STABLE_HANDSHAKE=1 RTC_STUN_URLS=stun:stun.l.google.com:19302`.
UAT adds `VITE_RTC_PLAYBACK_FIX=1 VITE_RTC_PEER_LEFT_STATES=1 VITE_RTC_WAKE_LOCK=1 VITE_RTC_RECONNECT_CAP=1
VITE_RTC_STALE_SIGNAL_GUARD=1 VITE_RTC_BLOCKED_BADGE=1` and the STUN list
`stun:turn.humancareconnect.co:3478,stun:stun.cloudflare.com:3478,stun:stun.l.google.com:19302` (frontend and
backend).

The e2e stack runs the backend with `NODE_ENV=development` and Vite's dev server, as `e2e/playwright.config.js`
always does; the browser cannot reach any STUN server (the test browser blocks every host but localhost).

## Other documents

- `pin-link-expiry-reconnect.md`: the old direct call's PIN link expiry bug (documented, not fixed).
