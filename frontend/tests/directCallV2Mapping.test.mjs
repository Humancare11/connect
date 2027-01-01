// Direct call v2, Phase 0: skeleton of the adapter mapping test.
//
// The new page (features/directCallV2/DirectCallV2.jsx, Phase 1) runs the appointment call engine (VideoCall.jsx)
// over the existing direct room. An adapter (features/directCallV2/directTransport.js) renames events both ways, e.g.
// video-offer <-> direct-video-offer. This file holds the approved mapping as the contract and checks it today:
//   1. every event VideoCall.jsx sends or listens to is in the contract: mapped, or deliberately not sent / not
//      expected on a direct room (an event nobody has decided about fails);
//   2. every direct event the contract names exists on today's server, or is one of the 3 approved new v2 events;
//   3. every event today's server sends to a direct room participant is in the contract (mapped, handled by the v2
//      page itself, or for admins only);
//   4. once directTransport.js exists (Phase 1), its mapping must equal this contract, and it must refuse an event
//      that is not in it. Until then these checks are marked todo.
// Reads source files as text on purpose: the question is which event names appear, not how the code runs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(here, "..", "src");
const SERVER = path.resolve(here, "..", "..", "backend", "server.js");
const read = (p) => fs.readFileSync(p, "utf8");

// The three socket events the approved design adds on the server (backend/services/directCallV2/).
export const NEW_V2_EVENTS = ["direct-v2-hello", "direct-v2-peer-rebuild", "direct-v2-fallback"];

// What VideoCall.jsx sends -> what goes out on the direct room.
export const OUTGOING = {
  "join-appointment-room": "join-direct-room", // the ack VideoCall.jsx waits for comes from direct-room-joined / direct-room-error
  "leave-appointment-room": "leave-direct-room",
  "video-offer": "direct-video-offer",
  "video-answer": "direct-video-answer",
  "ice-candidate": "direct-ice-candidate",
  "ice-restart-request": "direct-ice-restart-request",
  "request-peer-rebuild": "direct-v2-peer-rebuild",
  // Both become the one direct event that carries mic AND camera: the adapter must send the full current state.
  "camera-state": "direct-media-state",
  "media-state": "direct-media-state",
  "call-connected": "direct-call-connected",
  "call-stats": "direct-call-stats",
  "appointment-message": "direct-room-message", // text only: the direct room has no file attachments
  // "call-event" carries several kinds; each kind has its own direct event, or none.
  "call-event": {
    manual_retry: "direct-manual-retry",
    media_health: "direct-media-health",
    precall_check: "direct-precall-check",
    pc_rebuild: null,
  },
  "hc-ping": "hc-ping", // liveness probe, not call specific: same name on both
};

// Sent by VideoCall.jsx in appointment mode, never on a direct room (the reason is the contract).
export const NOT_SENT_IN_DIRECT = {
  "user-online": "direct guests have no account",
  "video-telemetry": "appointment-only log line; the direct room has none",
  "call-gate": "appointment waiting-room watch; the direct room has none",
};

// What arrives on the direct room -> what VideoCall.jsx hears.
export const INCOMING = {
  "direct-room-joined": "<join ack>", // answers the join-appointment-room ack with { ok: true }
  "direct-room-error": "room-access-denied", // code -> reason, e.g. full -> room_full
  "direct-peer-joined": "peer-joined", // no peerCapabilities here: they come with direct-v2-hello
  "direct-v2-hello": "<peer capabilities>",
  "direct-participant-left": "participant-left",
  "direct-peer-socket-down": "peer-socket-down",
  "direct-peer-socket-up": "peer-socket-up",
  "direct-video-offer": "video-offer", // the server sends no roomId: the adapter adds appointmentId
  "direct-video-answer": "video-answer",
  "direct-ice-candidate": "ice-candidate",
  "direct-ice-restart-request": "ice-restart-request",
  "direct-v2-peer-rebuild": "request-peer-rebuild",
  "direct-media-state": "media-state",
  "direct-duplicate-session": "duplicate-session",
  "direct-monitoring-active": "call-monitoring-active",
  "direct-room-message": "appointment-message",
  "signaling-error": "signaling-error", // its `event` field names the direct event: translate it back
};

// Handled by the v2 page itself, never passed to VideoCall.jsx.
export const PAGE_HANDLED = {
  "direct-pin-ok": "PIN flow, before the call",
  "direct-pin-error": "PIN flow, before the call",
  "direct-pin-conflict": "PIN flow, before the call",
  "direct-session-superseded": "back to PIN entry",
  "direct-seat-taken-over": "ends this device's call",
  "direct-room-closed": "admin ended the room",
  "presence-ping": "must be answered (ack) or the server frees the seat",
  "direct-v2-fallback": "switch off: back to the old page",
};

// Sent by the server but never to a call participant.
export const ADMIN_ONLY = ["direct-call-stats", "call-live-stats"];

// Appointment-only events VideoCall.jsx listens to; no direct room ever sends them.
export const APPOINTMENT_ONLY_INCOMING = [
  "appointment-chat-history",
  "appointment-updated",
  "appointment-access-revoked",
  "new-prescription",
  "camera-state", // the app's camera event: the direct room carries it inside direct-media-state
];

// Not call events, same on every page.
export const GENERIC = ["connect", "disconnect", "connect_error", "vpn-hint", "server-restarting", "active-users-count"];

// Event names a file sends or listens to (literal names only).
function eventsIn(source) {
  const sent = new Set();
  const heard = new Set();
  for (const m of source.matchAll(/\b(?:socket(?:\.timeout\([^)]*\))?\.emit(?:WithAck)?|signalGate\.send|sendRequest)\(\s*"([a-z0-9_-]+)"/gi)) sent.add(m[1]);
  for (const m of source.matchAll(/\bsocket\.(?:on|once|off)\(\s*"([a-z0-9_-]+)"/gi)) heard.add(m[1]);
  return { sent, heard };
}

function videoCallEvents() {
  const files = [
    "pages/VideoCall.jsx",
    "utils/useGateReport.js",
    "utils/socketLiveness.js",
    "utils/useVpnHint.js",
  ].map((f) => read(path.join(SRC, f)));
  const sent = new Set();
  const heard = new Set();
  for (const f of files) {
    const e = eventsIn(f);
    e.sent.forEach((x) => sent.add(x));
    e.heard.forEach((x) => heard.add(x));
  }
  // The gate's list of events held until the join is confirmed (all sent through signalGate.send).
  const gate = read(path.join(SRC, "utils/signalingGate.js"));
  const list = gate.match(/export const GATED_EVENTS = \[([\s\S]*?)\]/)?.[1] || "";
  for (const m of list.matchAll(/"([a-z0-9-]+)"/g)) sent.add(m[1]);
  return { sent, heard };
}

function serverDirectEvents() {
  const server = read(SERVER);
  const handled = new Set([...server.matchAll(/socket\.on\(\s*"([a-z0-9-]+)"/g)].map((m) => m[1]));
  const emitted = new Set([...server.matchAll(/emit(?:WithAck)?\(\s*"([a-z0-9-]+)"/g)].map((m) => m[1]));
  return { handled, emitted };
}

const directTargets = () => {
  const out = new Set();
  for (const v of Object.values(OUTGOING)) {
    if (typeof v === "string") out.add(v);
    else Object.values(v).forEach((x) => x && out.add(x));
  }
  return out;
};

test("every event VideoCall.jsx sends is mapped to a direct event or deliberately not sent", () => {
  const { sent } = videoCallEvents();
  const unknown = [...sent].filter((e) => !(e in OUTGOING) && !(e in NOT_SENT_IN_DIRECT));
  assert.deepEqual(unknown, [], `VideoCall.jsx sends events the direct-call-v2 mapping does not cover: ${unknown.join(", ")}`);
  assert.ok(sent.has("video-offer") && sent.has("join-appointment-room"), "event extraction found nothing: check the patterns");
});

test("every event VideoCall.jsx listens to has a direct source, or is appointment-only or generic", () => {
  const { heard } = videoCallEvents();
  const fromDirect = new Set(Object.values(INCOMING));
  const unknown = [...heard].filter(
    (e) => !fromDirect.has(e) && !APPOINTMENT_ONLY_INCOMING.includes(e) && !GENERIC.includes(e),
  );
  assert.deepEqual(unknown, [], `VideoCall.jsx listens to events the direct-call-v2 mapping does not cover: ${unknown.join(", ")}`);
});

test("every direct event the mapping sends exists on today's server, or is an approved new v2 event", () => {
  const { handled } = serverDirectEvents();
  const missing = [...directTargets()].filter((e) => !handled.has(e) && !NEW_V2_EVENTS.includes(e));
  assert.deepEqual(missing, [], `mapped to direct events the server does not handle: ${missing.join(", ")}`);
});

test("every direct event the mapping expects to receive is sent by today's server, or is an approved new v2 event", () => {
  const { emitted } = serverDirectEvents();
  const expected = [...Object.keys(INCOMING), ...Object.keys(PAGE_HANDLED)];
  const missing = expected.filter((e) => !emitted.has(e) && !NEW_V2_EVENTS.includes(e));
  assert.deepEqual(missing, [], `the mapping expects events the server never sends: ${missing.join(", ")}`);
});

test("every direct-room event today's server sends is in the mapping, handled by the page, or admin-only", () => {
  const { emitted } = serverDirectEvents();
  const directish = [...emitted].filter((e) => e.startsWith("direct-") || e === "presence-ping");
  const covered = new Set([...Object.keys(INCOMING), ...Object.keys(PAGE_HANDLED), ...ADMIN_ONLY]);
  const unknown = directish.filter((e) => !covered.has(e));
  assert.deepEqual(unknown, [], `the server sends direct events the mapping does not cover: ${unknown.join(", ")}`);
});

test("the three new v2 events are the only events the mapping adds", () => {
  const { handled, emitted } = serverDirectEvents();
  const all = new Set([...directTargets(), ...Object.keys(INCOMING), ...Object.keys(PAGE_HANDLED)]);
  const added = [...all].filter((e) => !handled.has(e) && !emitted.has(e)).sort();
  assert.deepEqual(added, [...NEW_V2_EVENTS].sort());
});

// ── Phase 1: the adapter itself ─────────────────────────────────────────────
// Expected exports of features/directCallV2/directTransport.js:
//   EVENT_MAP = { outgoing, incoming }   (same shape as OUTGOING / INCOMING above)
//   toDirect(event, payload) -> { event, payload } | null   (throws on an event not in the contract)
//   fromDirect(event, payload) -> { event, payload } | null (throws on an event not in the contract)
const ADAPTER = path.join(SRC, "features", "directCallV2", "directTransport.js");
const adapterExists = fs.existsSync(ADAPTER);
const todo = adapterExists ? false : "Phase 1: features/directCallV2/directTransport.js is not written yet";

test("adapter: its event map equals the approved contract", { todo }, async () => {
  const { EVENT_MAP } = await import(pathToFileURL(ADAPTER).href);
  assert.deepEqual(EVENT_MAP.outgoing, OUTGOING);
  assert.deepEqual(EVENT_MAP.incoming, INCOMING);
});

test("adapter: every mapped event goes through under its direct name, both ways", { todo }, async () => {
  const { toDirect, fromDirect } = await import(pathToFileURL(ADAPTER).href);
  for (const [from, to] of Object.entries(OUTGOING)) {
    if (typeof to !== "string") continue;
    assert.equal(toDirect(from, { appointmentId: "x" })?.event, to, `outgoing ${from}`);
  }
  for (const [type, to] of Object.entries(OUTGOING["call-event"])) {
    const out = toDirect("call-event", { appointmentId: "x", type });
    assert.equal(out?.event ?? null, to, `call-event ${type}`);
  }
  for (const [from, to] of Object.entries(INCOMING)) {
    if (to.startsWith("<")) continue;
    assert.equal(fromDirect(from, {})?.event, to, `incoming ${from}`);
  }
});

test("adapter: an event that is not in the contract is refused, both ways", { todo }, async () => {
  const { toDirect, fromDirect } = await import(pathToFileURL(ADAPTER).href);
  assert.throws(() => toDirect("not-a-real-event", {}));
  assert.throws(() => fromDirect("direct-not-a-real-event", {}));
});
