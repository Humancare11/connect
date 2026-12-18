// The direct call must never send gated signaling on a bare socket.emit: the
// server drops it (not_in_room) unless this socket's join was confirmed, and
// that is what utils/signalingGate.js guarantees. This reads the page source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DIRECT_GATED_EVENTS } from "./signalingGate.js";

const source = readFileSync(new URL("../pages/DirectVideoCall.jsx", import.meta.url), "utf8");
const emitted = [...source.matchAll(/socket\.emit\(\s*"([^"]+)"/g)].map((m) => m[1]);
const gated = [...source.matchAll(/directGate\.send\(\s*"([^"]+)"/g)].map((m) => m[1]);

// Sent raw on purpose, each for a stated reason.
const RAW_ALLOWED = new Set([
  "join-direct-room", // the join itself
  "leave-direct-room",
  "verify-direct-pin", // before any room
  "direct-session-takeover", // before any room
  "direct-manual-retry", // only while the gate is open, never queued (see forceReconnect)
  "direct-call-problem", // best-effort hints; the server ignores them when not in the room
  "direct-call-stats", // periodic, not worth resending
]);

test("no gated event is sent with a bare socket.emit", () => {
  for (const event of DIRECT_GATED_EVENTS) {
    assert.ok(!emitted.includes(event), `${event} is sent raw; use directGate.send`);
  }
});

test("every gated event is sent through the gate somewhere", () => {
  for (const event of DIRECT_GATED_EVENTS) {
    assert.ok(gated.includes(event), `${event} is never sent through directGate.send`);
  }
});

test("a new raw socket.emit must be classified: gated, or listed here with a reason", () => {
  for (const event of new Set(emitted)) {
    assert.ok(RAW_ALLOWED.has(event), `${event}: add it to DIRECT_GATED_EVENTS or to RAW_ALLOWED with a reason`);
  }
});

test("the manual retry is only sent while the gate is open", () => {
  const at = source.indexOf('socket.emit("direct-manual-retry"');
  assert.ok(at > 0);
  assert.ok(source.slice(Math.max(0, at - 120), at).includes("directGate.isOpen()"));
});

test("the page never confirms a join without the server's answer", () => {
  assert.ok(!/directGate\.confirm\(/.test(source.replace(/handleJoinAccepted[\s\S]*?clearJoinTimers\(\);/, "")), "confirm only inside handleJoinAccepted");
});
