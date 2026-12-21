import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildStunOnlyConfig, hasTurnServer, STUN_ONLY_CONFIG } from "./rtcIceConfig.js";

test("the build-time config is STUN only", () => {
  assert.equal(hasTurnServer(STUN_ONLY_CONFIG.iceServers), false);
  assert.ok(STUN_ONLY_CONFIG.iceServers.length > 0);
});

test("TURN urls in the STUN variable are ignored", () => {
  const config = buildStunOnlyConfig(
    "turn:turn.example.com:3478,turns:turn.example.com:443,stun:stun.example.com:3478",
  );
  assert.deepEqual(config.iceServers, [{ urls: "stun:stun.example.com:3478" }]);
  assert.equal(hasTurnServer(buildStunOnlyConfig("turn:turn.example.com:3478").iceServers), false);
});

test("no source or tracked env file reads a static TURN setting", () => {
  const forbidden = /VITE_RTC_(TURN_[A-Z]+|ICE_SERVERS_JSON)/;
  for (const file of ["./rtcIceConfig.js", "../pages/DirectVideoCall.jsx", "../pages/VideoCall.jsx", "../../.env.production"]) {
    assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), "utf8"), forbidden, file);
  }
});

test("the appointment call's fallback reads the same STUN list as the direct call", () => {
  const source = readFileSync(new URL("../pages/VideoCall.jsx", import.meta.url), "utf8");
  assert.match(source, /const FALLBACK_ICE_CONFIG = STUN_ONLY_CONFIG;/);
});

test("the agreed STUN list: own TURN host, Cloudflare, Google, in that order", () => {
  const config = buildStunOnlyConfig(
    "stun:turn.example.com:3478,stun:stun.cloudflare.com:3478,stun:stun.l.google.com:19302",
  );
  assert.deepEqual(
    config.iceServers.map((s) => s.urls),
    ["stun:turn.example.com:3478", "stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"],
  );
});
