import test from "node:test";
import assert from "node:assert/strict";
import {
  gathersRelayCandidate,
  mediaFromStream,
  relayMessage,
  relayServersFor,
  summarizePrecheck,
  testRelays,
} from "./precallCheck.js";

const SERVERS = [
  { urls: "stun:stun.example.com:19302" },
  {
    urls: [
      "turn:a.example.com:3478?transport=udp",
      "turn:a.example.com:3478?transport=tcp",
      "turns:a.example.com:443?transport=tcp",
    ],
    username: "u",
    credential: "p",
  },
  { urls: "turn:b.example.com:3478", username: "u2", credential: "p2" },
];

// Emits one candidate (or none) according to the urls it was given.
function fakePeerConnection(behaviour, made = []) {
  return class {
    constructor(config) {
      this.config = config;
      this.closed = false;
      made.push(this);
    }
    createDataChannel() {}
    createOffer() {
      return Promise.resolve({ type: "offer", sdp: "" });
    }
    setLocalDescription() {
      const outcome = behaviour(this.config.iceServers.flatMap((s) => s.urls));
      queueMicrotask(() => {
        if (outcome === "relay") this.onicecandidate({ candidate: { candidate: "candidate:1 1 udp 1 1.2.3.4 5 typ relay" } });
        else if (outcome === "none") this.onicecandidate({ candidate: null });
      });
      return Promise.resolve();
    }
    close() {
      this.closed = true;
    }
  };
}

test("servers are split by transport, keeping their credentials", () => {
  assert.deepEqual(relayServersFor(SERVERS, "udp").map((s) => s.urls), [
    ["turn:a.example.com:3478?transport=udp"],
    ["turn:b.example.com:3478"],
  ]);
  assert.deepEqual(relayServersFor(SERVERS, "tls"), [
    { urls: ["turns:a.example.com:443?transport=tcp"], username: "u", credential: "p" },
  ]);
  assert.deepEqual(relayServersFor([{ urls: "turn:x:3478" }], "udp"), [], "no credential, not usable");
  assert.deepEqual(relayServersFor(undefined, "udp"), []);
});

test("each transport is tested relay-only and the connection is closed", async () => {
  const made = [];
  const PeerConnection = fakePeerConnection((urls) => (urls[0].includes("transport=tcp") && urls[0].startsWith("turn:") ? "none" : "relay"), made);
  assert.deepEqual(await testRelays(SERVERS, { PeerConnection }), { udp: "pass", tcp: "fail", tls: "pass" });
  assert.equal(made.length, 3);
  assert.ok(made.every((pc) => pc.closed && pc.config.iceTransportPolicy === "relay"));
});

test("no TURN server: not tested, and no connection is opened", async () => {
  const made = [];
  const PeerConnection = fakePeerConnection(() => "relay", made);
  assert.deepEqual(await testRelays([{ urls: "stun:s.example.com" }], { PeerConnection }), {
    udp: "not_tested",
    tcp: "not_tested",
    tls: "not_tested",
  });
  assert.equal(made.length, 0);
});

test("silence times out as a failure, and a throwing browser is a failure", async () => {
  const PeerConnection = fakePeerConnection(() => "silent");
  assert.equal(await gathersRelayCandidate(relayServersFor(SERVERS, "udp"), { PeerConnection, timeoutMs: 20 }), false);
  class Broken {
    constructor() {
      throw new Error("unsupported");
    }
  }
  assert.equal(await gathersRelayCandidate([], { PeerConnection: Broken }), false);
});

test("the report summary is pass / fail only", () => {
  assert.deepEqual(
    summarizePrecheck({
      media: { camera: false, microphone: true },
      relay: { udp: "fail", tcp: "pass", tls: "not_tested" },
      inApp: true,
    }),
    { camera: "fail", microphone: "pass", browser: "fail", udp: "fail", tcp: "pass" },
  );
});

test("connection messages", () => {
  assert.equal(relayMessage(null).status, "checking");
  assert.equal(relayMessage({ udp: "pass", tcp: "pass", tls: "not_tested" }).status, "ok");
  assert.match(relayMessage({ udp: "fail", tcp: "pass", tls: "pass" }).text, /blocks UDP/);
  assert.match(relayMessage({ udp: "fail", tcp: "fail", tls: "fail" }).text, /Could not reach/);
  assert.match(relayMessage({ udp: "not_tested", tcp: "not_tested", tls: "not_tested" }).text, /could not be tested/);
});

test("mediaFromStream reports what the live tracks hold, so a working camera is a pass", () => {
  const stream = (...t) => ({ getTracks: () => t });
  const trk = (kind, readyState = "live") => ({ kind, readyState });
  assert.deepEqual(mediaFromStream(stream(trk("video"), trk("audio"))), { camera: true, microphone: true });
  assert.deepEqual(mediaFromStream(stream(trk("audio"))), { camera: false, microphone: true });
  assert.deepEqual(mediaFromStream(stream(trk("video", "ended"), trk("audio"))), { camera: false, microphone: true });
  assert.deepEqual(mediaFromStream(null), { camera: false, microphone: false });
  assert.equal(summarizePrecheck({ media: mediaFromStream(stream(trk("video"))), relay: {}, inApp: false }).camera, "pass");
});
