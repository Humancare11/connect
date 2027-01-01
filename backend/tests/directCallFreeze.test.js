// Freeze check for the old direct (guest link) call while Direct call v2 is built (see tests/helpers/directCallFreeze.js
// for exactly what is covered). Fails when any of today's pieces is changed or removed; new pieces are allowed.
//
// The fingerprints were taken from uat 16eb28d5 (Dec 31, 2026). Only refresh them when a change to the old direct call
// has been explicitly approved:  DIRECT_CALL_FREEZE_UPDATE=1 node --test tests/directCallFreeze.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { currentFingerprints } = require("./helpers/directCallFreeze");

const MANIFEST = path.join(__dirname, "fixtures", "directCallFreeze.json");

test("the old direct call is unchanged (page, route, controller, router and server handlers)", () => {
  const now = currentFingerprints();
  if (process.env.DIRECT_CALL_FREEZE_UPDATE === "1") {
    fs.writeFileSync(MANIFEST, JSON.stringify({ takenFrom: "uat 16eb28d5", pieces: now }, null, 2) + "\n");
    return;
  }
  const { pieces: frozen } = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const changed = [];
  const removed = [];
  for (const [piece, hash] of Object.entries(frozen)) {
    if (!(piece in now)) removed.push(piece);
    else if (now[piece] !== hash) changed.push(piece);
  }
  assert.deepEqual(
    { changed, removed },
    { changed: [], removed: [] },
    `The old direct call must not change during Direct call v2.\n` +
      (changed.length ? `Changed:\n  ${changed.join("\n  ")}\n` : "") +
      (removed.length ? `Removed or renamed:\n  ${removed.join("\n  ")}\n` : ""),
  );
});

test("the freeze check still finds every kind of piece it is meant to cover", () => {
  const keys = Object.keys(currentFingerprints());
  // If one of these disappears, the check above would silently cover less.
  for (const needle of [
    "frontend/src/pages/DirectVideoCall.jsx (whole file)",
    'frontend/src/App.jsx <Route path="/direct-video-call/:roomId">',
    "backend/controllers/directVideoRoomController.js (whole file)",
    'backend/server.js socket.on("join-direct-room")',
    'backend/server.js socket.on("direct-video-offer")',
    "backend/server.js function handlePinRoomJoin",
  ]) {
    assert.ok(keys.includes(needle), `freeze check no longer finds: ${needle}`);
  }
});
