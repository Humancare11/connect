# Video-call reconnect e2e tests (Playwright)

Two real Chromium browsers (a doctor and a patient, in separate contexts, with
a fake camera/mic) join the same call; the tests break one side's connection
and check that **inbound video frames keep increasing on both sides**. Nothing
in the app is modified.

## Run it (one command)

```bash
cd connect/e2e
npm install
npx playwright install chromium     # first time only
npx playwright test
```

That single `npx playwright test` starts the whole local stack itself, seeds
it, logs in, runs the tests and tears everything down:

| Piece | How |
|---|---|
| MongoDB | a **throwaway** `mongod` on port 27018 in a fresh temp dir (needs `mongod` on PATH, or set `MONGOD_BIN`) |
| Backend | `node server.js` in `../backend`, on port 5000, with `MONGO_URI` overridden to the throwaway DB (your `backend/.env` is otherwise used, e.g. for `JWT_SECRET`; mail is pointed at a dead port) |
| Frontend | `npm run dev` in `../frontend` on port 5173 (proxies `/api` and `/socket.io` to `:5000`) |
| Data | a doctor, a patient, a `confirmed` appointment and a direct-call room, created by `helpers/seed.js` |
| Credentials | generated randomly per run in local mode (nothing hardcoded) |

**Safety:** the seed step refuses to run unless the Mongo host is localhost, and
the run aborts if ports 5000/5173/27018 are already busy, so it can never end
up using (or writing to) your real database. Stop any running dev backend or
frontend first.

If you'd rather start the stack yourself, the equivalent manual commands are:

```bash
mongod --dbpath <empty-dir> --port 27018 --bind_ip 127.0.0.1
cd connect/backend  && MONGO_URI=mongodb://127.0.0.1:27018/hcc_e2e PORT=5000 node server.js
cd connect/frontend && npm run dev -- --port 5173 --strictPort
```

### Against an existing environment (e.g. staging)

```bash
E2E_BASE_URL=https://staging.example.com \
TEST_DOCTOR_EMAIL=... TEST_DOCTOR_PASSWORD=... \
TEST_PATIENT_EMAIL=... TEST_PATIENT_PASSWORD=... \
TEST_APPOINTMENT_ID=<confirmed appointment linking those two users> \
TEST_DIRECT_ROOM_ID=<active direct-call room id>   # optional; the direct-call test is skipped without it
npx playwright test
```

No servers are started and nothing is seeded. Create the appointment with a
normal booking (status must be `confirmed`, doctor and patient assigned); the
direct room via the admin "direct video room" tool. The repo has no seed script
for these, so `helpers/seed.js` (local only) is the reference for the shape.

## No analytics traffic

The test browser cannot resolve `googletagmanager.com` or `livechatinc.com` (a
launch argument in `playwright.config.js`), so runs never reach the analytics
container or the LiveChat widget. `tests/tracker-block.spec.js` proves it. Running against an
existing environment with `E2E_BASE_URL` keeps the same block.

## Workers

Tests run **one at a time by default** (`workers: 1` in `playwright.config.js`)
— the suite shares server-side state (one appointment/doctor/patient, and
several tests intentionally race two-or-more browser contexts against the
same signaling room), so parallel workers don't just run faster, they produce
failures that have nothing to do with the app. Override with
`E2E_WORKERS=<n> npx playwright test` for a deliberate parallel run.

A full run of all 6 spec files (53 tests) with `workers=1` takes **~30
minutes**.

## Output

- `test-results/<test-title>-doctor.log` / `-patient.log` (direct call: `-host` / `-guest`) — every console line from each page
- `test-results/failures/<run>/<spec>--<title>/` — saved automatically for every failed test: one console log per page, `backend.log` (local servers' output) and `error.txt`. Kept across runs; delete when no longer needed. Do not pass `--reporter`: it replaces the configured reporters and `backend.log` is not written
- `test-results/summary.md` — pass/fail table (also printed at the end)
- `test-results/html-report/` — `npm run report`

## How the tests work (and their limits)

- **Video check:** an init script subclasses `window.RTCPeerConnection` in the
  *test* browser to keep a handle on each pc; `helpers/harness.js` reads
  `inbound-rtp` `framesDecoded` via `getStats()` and requires it to increase.
- **"Retry" is real, the connection drop is simulated.** The Retry button only
  appears after the app decides its pc is stuck. `simulateStall()` fakes the
  pc's `connectionState`/`iceConnectionState` and calls the app's own
  state-change handlers, so the app runs its real stall logic and shows its real
  Retry button ~12s later; clicking it performs a genuine teardown/rebuild and
  the *other* side reacts to the real fresh offer. What is **not** covered is the
  network itself failing.
- **Real network-drop test: skipped.** Chromium's offline emulation doesn't
  affect WebRTC media, and two local browsers connect over loopback/LAN, so
  cutting traffic needs OS-level tooling (firewall rules needing admin, or
  toxiproxy/iptables in Docker plus a TURN-only ICE config). That isn't simple
  or portable here (no Docker on this machine), so it's left out.
- The assertions on `[RETRY-DEBUG]` log lines need the app's debug logging on.
  `RETRY_DEBUG` in `frontend/src/utils/retryDebug.js` now reads
  `VITE_RETRY_DEBUG` (off by default); `playwright.config.js` sets
  `VITE_RETRY_DEBUG=true` for the Vite dev server it starts. If you point the
  suite at some other server, that build needs the same variable, or those
  tests will fail on their log assertions by design.

## Resilience specs (real faults, automatic recovery)

`tests/resilience-appointment.spec.js` and `tests/resilience-direct.spec.js` break
the network, the signaling socket, the backend process, the local camera/mic
and (optionally) the TURN relay, and assert that the call recovers **without
anyone clicking anything** (real inbound frames on both sides, sendrecv
negotiated, no error screen, socket reconnected, no page errors). The
unrecoverable cases (ended appointment, closed/expired/invalid link) must show a
clear message and a working button, never a blank screen.

```bash
cd connect/e2e
npx playwright test tests/resilience-appointment.spec.js tests/resilience-direct.spec.js
npx playwright test tests/resilience-appointment.spec.js --repeat-each=3   # flakiness check
```

How faults are injected (nothing in the app is modified):

| Fault | How |
|---|---|
| network drop / flapping | `context.setOffline()` |
| server closes the socket | `socket.io.engine.close()` on the app's own socket module (dev server) |
| server replies `room_full` / `server_error` / `closed` | the next N emits of an event are swallowed and answered locally |
| backend restart | `helpers/resilience.js` kills the process listening on :5000 and starts a fresh one against the same throwaway DB |
| tab hidden / frozen | `visibilityState` override + offline + socket drop |
| camera / mic unplugged | `track.stop()` on the page's captured tracks |
| real media outage, packet loss, latency | a local TURN relay that the test starts/stops (see below) |

### Relay / TURN scenarios

These need a local TURN server and are skipped unless `E2E_TURN_DIR` points at a
folder containing `turn-server.js` and a `node_modules/node-turn` (it is not a repo
dependency):

```bash
mkdir turn && cd turn && npm init -y && npm i node-turn
cp ../e2e/helpers/turn-server.js .
E2E_TURN_DIR=$PWD RTC_TURN_URLS="turn:127.0.0.1:3478?transport=udp" TURN_STATIC_AUTH_SECRET=e2e-turn-secret npx playwright test tests/resilience-*.spec.js
```

`RTC_TURN_URLS` / `TURN_STATIC_AUTH_SECRET` must be set in the environment you start
Playwright from (the backend refuses to boot without them); the test TURN server
signs/accepts the same coturn-style REST credentials the backend mints.

### Token-expiry scenario

Run with a short access-token lifetime so a token really expires mid-call:
`ACCESS_TOKEN_TTL=20s npx playwright test tests/resilience-token.spec.js`.
