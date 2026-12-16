import test from "node:test";
import assert from "node:assert/strict";
import {
  permissionHelpEnabled, detectBrowserKind, permissionSteps, missingLabel, permissionProblem,
  watchMediaPermissions, createAutoRetryGate, markAutoJoin, consumeAutoJoin,
  createSilenceWatch, audioPacketsReceived,
  bannerCopy, initialsOf, localMediaState, mediaStatePayload, peerMediaState, peerTags, peerLine, camHidden,
  usermediaSupported, usermediaConstraints, usefulStream, publishLocalTrack, reviveCameraAfterMicDenial, blockedWhat, hasMediaSettled,
  classifyMediaFailure, noteMediaRequest, getMediaFailure, setMediaFailure, DEVICE_FAILURE_TEXT,
} from "./permissionHelp.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
const WIN_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const WIN_EDGE = WIN_CHROME + " Edg/124.0";
const FIREFOX = "Mozilla/5.0 (Windows NT 10.0; rv:125.0) Gecko/20100101 Firefox/125.0";

test("flag is OFF unless 1/true/on/yes", () => {
  for (const v of [undefined, null, "", "0", "false", "off"]) assert.equal(permissionHelpEnabled(v), false);
  for (const v of ["1", "true", "ON", " yes "]) assert.equal(permissionHelpEnabled(v), true);
});

test("browser detection", () => {
  assert.equal(detectBrowserKind({ userAgent: IPHONE }), "ios-safari");
  assert.equal(detectBrowserKind({ userAgent: WIN_CHROME.replace("Windows NT 10.0; Win64; x64", "Macintosh; Intel Mac OS X 10_15_7"), platform: "MacIntel", maxTouchPoints: 5 }), "ios-safari"); // iPadOS
  assert.equal(detectBrowserKind({ userAgent: ANDROID }), "android-chrome");
  assert.equal(detectBrowserKind({ userAgent: WIN_CHROME }), "desktop-chromium");
  assert.equal(detectBrowserKind({ userAgent: WIN_EDGE }), "desktop-chromium");
  assert.equal(detectBrowserKind({ userAgent: FIREFOX }), "other");
  assert.equal(detectBrowserKind({ userAgent: WIN_CHROME, platform: "MacIntel", maxTouchPoints: 0 }), "desktop-chromium");
});

test("steps name the right menus and only what is blocked", () => {
  assert.match(permissionSteps("ios-safari", { audio: false, video: true }).join(" "), /aA.*Website settings \u203A Camera \u203A Allow/s);
  assert.match(permissionSteps("ios-safari", { audio: true, video: false }).join(" "), /Settings \u203A Safari \u203A Microphone and choose Allow/);
  assert.match(permissionSteps("android-chrome", { audio: true, video: true }).join(" "), /lock icon.*Permissions \u203A Camera and Microphone/s);
  assert.match(permissionSteps("desktop-chromium", { audio: false, video: true }).join(" "), /blocked camera icon.*Always allow/);
  assert.doesNotMatch(permissionSteps("desktop-chromium", { audio: false, video: true }).join(" "), /microphone/i);
  assert.ok(permissionSteps("nope").length > 0);
  assert.equal(blockedWhat({ audio: true, video: true }), "Camera and Microphone");
});

test("banner copy: camera / mic / both x doctor / patient / unknown", () => {
  assert.deepEqual(bannerCopy({ audio: false, video: true, otherRole: "doctor" }),
    { message: "Your camera is blocked, so the doctor can't see you.", button: "Allow camera" });
  assert.deepEqual(bannerCopy({ audio: true, video: false, otherRole: "doctor" }),
    { message: "Your microphone is blocked, so the doctor can't hear you.", button: "Allow microphone" });
  assert.deepEqual(bannerCopy({ audio: true, video: true, otherRole: "doctor" }),
    { message: "Your camera and microphone are blocked. The doctor can't see or hear you.", button: "Allow microphone and camera" });
  assert.equal(bannerCopy({ audio: false, video: true, otherRole: "patient" }).message, "Your camera is blocked, so the patient can't see you.");
  assert.equal(bannerCopy({ audio: true, video: false, otherRole: "patient" }).message, "Your microphone is blocked, so the patient can't hear you.");
  assert.equal(bannerCopy({ audio: true, video: true, otherRole: "patient" }).message, "Your camera and microphone are blocked. The patient can't see or hear you.");
  assert.equal(bannerCopy({ audio: true, video: true, otherRole: "" }).message, "Your camera and microphone are blocked. The other person can't see or hear you.");
  for (const role of ["doctor", "patient", ""]) for (const [a, v] of [[false, true], [true, false], [true, true]]) {
    const { message, button } = bannerCopy({ audio: a, video: v, otherRole: role });
    assert.doesNotMatch(message + button, /!/);
  }
});

test("own state: off (by choice) is not blocked", () => {
  assert.deepEqual(localMediaState({ micMissing: false, camMissing: false, micOn: false, camOn: true }), { mic: "muted", cam: "on" });
  assert.deepEqual(localMediaState({ micMissing: false, camMissing: false, micOn: true, camOn: false }), { mic: "on", cam: "off" });
  assert.deepEqual(localMediaState({ micMissing: true, camMissing: false, micOn: false, camOn: true }), { mic: "blocked", cam: "on" });
  assert.deepEqual(localMediaState({ micMissing: false, camMissing: true, micOn: true, camOn: false }), { mic: "on", cam: "blocked" });
  assert.equal(camHidden("off"), true);
  assert.equal(camHidden("blocked"), true);
  assert.equal(camHidden("on"), false);
});

test("what we send: off flags stay true when blocked, blocked flags only when blocked", () => {
  assert.deepEqual(mediaStatePayload({ micMissing: false, camMissing: false, micOn: false, camOn: true }), { isMicOff: true, isCamOff: false });
  assert.deepEqual(mediaStatePayload({ micMissing: true, camMissing: false, micOn: true, camOn: true }), { isMicOff: true, isCamOff: false, micBlocked: true });
  assert.deepEqual(mediaStatePayload({ micMissing: false, camMissing: true, micOn: true, camOn: true }), { isMicOff: false, isCamOff: true, cameraBlocked: true });
  assert.deepEqual(mediaStatePayload({ micMissing: true, camMissing: true, micOn: false, camOn: false }), { isMicOff: true, isCamOff: true, micBlocked: true, cameraBlocked: true });
});

test("other person: blocked vs off vs old client (silence guess only as fallback)", () => {
  assert.deepEqual(peerMediaState({ isMicOff: true, micBlocked: true }), { mic: "blocked", cam: "on" });
  assert.deepEqual(peerMediaState({ isMicOff: true }), { mic: "muted", cam: "on" });
  assert.deepEqual(peerMediaState({ isCamOff: true, cameraBlocked: true }), { mic: "on", cam: "blocked" });
  assert.deepEqual(peerMediaState({ isCamOff: true }), { mic: "on", cam: "off" });
  assert.deepEqual(peerMediaState(null, { silentGuess: true }), { mic: "guess", cam: "on" });
  assert.deepEqual(peerMediaState(null), { mic: "on", cam: "on" });
  // a real message beats the guess
  assert.deepEqual(peerMediaState({ isMicOff: false }, { silentGuess: true }), { mic: "on", cam: "on" });
});

test("tags: muted / off are quiet, blocked are warnings", () => {
  const labels = (state) => peerTags(state).map((t) => `${t.level}:${t.label}`);
  assert.deepEqual(labels({ mic: "muted", cam: "on", peerRole: "patient" }), ["warn:Patient muted"]);
  assert.deepEqual(labels({ mic: "on", cam: "off", peerRole: "doctor" }), ["warn:Doctor camera off"]);
  assert.deepEqual(labels({ mic: "blocked", cam: "on", peerRole: "patient" }), ["warn:Patient's microphone is blocked"]);
  assert.deepEqual(labels({ mic: "on", cam: "blocked", peerRole: "patient" }), ["warn:Patient's camera is blocked"]);
  assert.deepEqual(labels({ mic: "guess", cam: "on" }), ["warn:Guest's microphone is off or blocked"]);
  assert.deepEqual(peerTags({ mic: "on", cam: "on" }), []);
});

test("line only when blocked: camera / mic / both x patient / doctor", () => {
  for (const [role, who, Who] of [["patient", "the patient", "The patient"], ["doctor", "the doctor", "The doctor"], ["", "the other person", "The other person"]]) {
    assert.equal(peerLine({ mic: "on", cam: "blocked", peerRole: role }), `${Who} can't be seen until they allow it.`);
    assert.equal(peerLine({ mic: "blocked", cam: "on", peerRole: role }), `You can't hear ${who} until they allow it.`);
    assert.equal(peerLine({ mic: "blocked", cam: "blocked", peerRole: role }), `${Who} can't be seen or heard until they allow it.`);
    // turned off by the person: no warning line
    assert.equal(peerLine({ mic: "muted", cam: "off", peerRole: role }), "");
    assert.equal(peerLine({ mic: "muted", cam: "on", peerRole: role }), "");
    assert.equal(peerLine({ mic: "on", cam: "off", peerRole: role }), "");
    // off + blocked mix: the line is about the blocked one only
    assert.equal(peerLine({ mic: "muted", cam: "blocked", peerRole: role }), `${Who} can't be seen until they allow it.`);
    assert.equal(peerLine({ mic: "blocked", cam: "off", peerRole: role }), `You can't hear ${who} until they allow it.`);
  }
  assert.doesNotMatch(peerLine({ mic: "blocked", cam: "blocked", peerRole: "doctor" }), /!/);
});

test("<usermedia> feature detection", () => {
  assert.equal(usermediaSupported({ HTMLUserMediaElement: class {} }), true);
  assert.equal(usermediaSupported({}), false);
  assert.equal(usermediaSupported(null), false);
  assert.deepEqual(usermediaConstraints({ audio: false, video: true }), { audio: false, video: true });
  assert.deepEqual(usermediaConstraints({ audio: true }), { audio: true, video: false });
});

const fakeTrack = (kind, readyState = "live") => ({ kind, readyState });
test("a stream is useful only if it has a live track of a missing kind", () => {
  const stream = (tracks) => ({ getTracks: () => tracks });
  assert.equal(usefulStream(stream([fakeTrack("video")]), { audio: false, video: true }), true);
  assert.equal(usefulStream(stream([fakeTrack("audio")]), { audio: false, video: true }), false);
  assert.equal(usefulStream(stream([fakeTrack("video", "ended")]), { audio: false, video: true }), false);
  assert.equal(usefulStream(null, { audio: true, video: true }), false);
});

function fakePc(transceivers) {
  const added = [];
  return { added, getTransceivers: () => transceivers, addTrack: (t, s) => added.push([t, s]) };
}
const fakeTransceiver = (kind, { senderTrack = null, direction = "recvonly" } = {}) => {
  const tr = {
    direction, stopped: false,
    receiver: { track: { kind } },
    sender: { track: senderTrack, replaced: null, replaceTrack: async (t) => { tr.sender.track = t; tr.sender.replaced = t; } },
  };
  return tr;
};

test("publish: idle receive-only transceiver gets the track and flips to sendrecv", async () => {
  const tr = fakeTransceiver("video");
  const pc = fakePc([fakeTransceiver("audio", { senderTrack: fakeTrack("audio"), direction: "sendrecv" }), tr]);
  const track = fakeTrack("video");
  const out = await publishLocalTrack(pc, track, {});
  assert.deepEqual(out, { action: "useIdleTransceiver", needsNegotiation: true });
  assert.equal(tr.sender.track, track);
  assert.equal(tr.direction, "sendrecv");
  assert.equal(pc.added.length, 0);
});

test("publish: existing sender is replaced; no renegotiation when it already sends", async () => {
  const tr = fakeTransceiver("audio", { senderTrack: fakeTrack("audio", "ended"), direction: "sendrecv" });
  const out = await publishLocalTrack(fakePc([tr]), fakeTrack("audio"), {});
  assert.deepEqual(out, { action: "replaceTrack", needsNegotiation: false });
});

test("publish: a sender on a receive-only transceiver is switched to sendrecv", async () => {
  const tr = fakeTransceiver("audio", { senderTrack: fakeTrack("audio", "ended"), direction: "recvonly" });
  const out = await publishLocalTrack(fakePc([tr]), fakeTrack("audio"), {});
  assert.equal(out.needsNegotiation, true);
  assert.equal(tr.direction, "sendrecv");
});

test("publish: no transceiver of that kind at all -> addTrack", async () => {
  const pc = fakePc([fakeTransceiver("audio", { senderTrack: fakeTrack("audio"), direction: "sendrecv" })]);
  const track = fakeTrack("video");
  const out = await publishLocalTrack(pc, track, { id: "s" });
  assert.deepEqual(out, { action: "addTrack", needsNegotiation: true });
  assert.equal(pc.added[0][0], track);
});

test("initials", () => {
  assert.equal(initialsOf("Asha Rao"), "AR");
  assert.equal(initialsOf("  priya "), "P");
  assert.equal(initialsOf("Dr Anil Kumar Singh"), "DS");
  assert.equal(initialsOf(""), "?");
  assert.equal(initialsOf(undefined), "?");
});

test("labels and permission-problem logic", () => {
  assert.equal(missingLabel({ audioMissing: true, videoMissing: true }), "microphone and camera");
  assert.equal(missingLabel({ audioMissing: true }), "microphone");
  assert.equal(missingLabel({ videoMissing: true }), "camera");
  assert.equal(missingLabel({}), "");
  // denied / unknown / prompt are permission problems; granted + missing is a device problem
  assert.equal(permissionProblem({ audioMissing: true, states: { microphone: "denied" } }).any, true);
  assert.equal(permissionProblem({ audioMissing: true, states: {} }).any, true);
  assert.equal(permissionProblem({ audioMissing: true, states: { microphone: "granted" } }).any, false);
  assert.deepEqual(
    permissionProblem({ audioMissing: true, videoMissing: true, states: { microphone: "granted", camera: "denied" } }),
    { audio: false, video: true, any: true },
  );
  assert.equal(permissionProblem({ states: { microphone: "denied" } }).any, false);
});

function fakeNav(map) {
  const statuses = {};
  return {
    statuses,
    permissions: {
      query: async ({ name }) => {
        if (!(name in map)) throw new TypeError("unsupported");
        const listeners = [];
        const status = {
          state: map[name],
          addEventListener: (_e, fn) => listeners.push(fn),
          removeEventListener: (_e, fn) => listeners.splice(listeners.indexOf(fn), 1),
          fire(state) { status.state = state; listeners.slice().forEach((fn) => fn()); },
          listeners,
        };
        statuses[name] = status;
        return status;
      },
    },
  };
}

test("watchMediaPermissions reports changes and stops", async () => {
  const nav = fakeNav({ microphone: "denied", camera: "denied" });
  const seen = [];
  const watch = await watchMediaPermissions(nav, (s) => seen.push(s));
  assert.deepEqual(watch.states, { microphone: "denied", camera: "denied" });
  assert.equal(watch.changeSupported, true);
  nav.statuses.microphone.fire("granted");
  assert.deepEqual(seen.at(-1), { microphone: "granted", camera: "denied" });
  watch.stop();
  assert.equal(nav.statuses.microphone.listeners.length, 0);
});

test("Safari-like: query throws -> unknown, no change events, never throws", async () => {
  const watch = await watchMediaPermissions(fakeNav({}), () => {});
  assert.deepEqual(watch.states, { microphone: "unknown", camera: "unknown" });
  assert.equal(watch.changeSupported, false);
  const none = await watchMediaPermissions({}, () => {});
  assert.equal(none.changeSupported, false);
});

test("auto-retry gate: min gap and attempt cap", () => {
  let t = 0;
  const gate = createAutoRetryGate({ minGapMs: 2000, maxAttempts: 2, now: () => t });
  assert.equal(gate.allow(), true);
  t = 500; assert.equal(gate.allow(), false);
  t = 2500; assert.equal(gate.allow(), true);
  t = 9000; assert.equal(gate.allow(), false); // cap
  gate.reset();
  assert.equal(gate.allow(), true);
});

test("auto-join marker: fresh once, expires, consumed", () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  assert.equal(consumeAutoJoin(storage, "r1", 1000), false);
  markAutoJoin(storage, "r1", 1000);
  assert.equal(consumeAutoJoin(storage, "r1", 5000), true);
  assert.equal(consumeAutoJoin(storage, "r1", 5000), false); // consumed
  markAutoJoin(storage, "r1", 1000);
  assert.equal(consumeAutoJoin(storage, "r1", 1000 + 3 * 60 * 1000), false); // stale
  markAutoJoin(storage, "r1", 1000);
  assert.equal(consumeAutoJoin(storage, "r2", 2000), false); // other room
  assert.equal(consumeAutoJoin({ getItem() { throw new Error("x"); }, removeItem() {} }, "r1"), false);
});

test("silence watch: silent after 4.5s of no packets, clears at once on audio", () => {
  const w = createSilenceWatch({ silentMs: 4500 });
  assert.equal(w.sample(100, 0), false);
  assert.equal(w.sample(150, 1000), false); // growing
  assert.equal(w.sample(150, 4000), false); // 3s, not yet
  assert.equal(w.sample(150, 5600), true);  // 4.6s since growth
  assert.equal(w.sample(151, 6000), false); // audio arrived
  assert.equal(w.sample(151, 6500), false);
  assert.equal(w.sample(null, 20000), false); // no stats yet: keeps last answer
  w.reset();
  assert.equal(w.silent, false);
});

test("silence watch: a track that never sends a packet becomes silent", () => {
  const w = createSilenceWatch({ silentMs: 4500 });
  assert.equal(w.sample(0, 0), false);
  assert.equal(w.sample(0, 3000), false);
  assert.equal(w.sample(0, 4600), true);
});

test("audioPacketsReceived sums inbound audio only", () => {
  const report = new Map([
    ["a", { type: "inbound-rtp", kind: "audio", packetsReceived: 10 }],
    ["b", { type: "inbound-rtp", kind: "video", packetsReceived: 999 }],
    ["c", { type: "outbound-rtp", kind: "audio", packetsSent: 5 }],
  ]);
  assert.equal(audioPacketsReceived(report), 10);
  assert.equal(audioPacketsReceived(new Map()), null);
  assert.equal(audioPacketsReceived(undefined), null);
});

const FIREFOX_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/124.0 Mobile/15E148 Safari/605.1.15";
const CHROME_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0.0 Mobile/15E148 Safari/604.1";

test("iPhone Firefox/Chrome get the Settings-app steps, Safari keeps the aA steps", () => {
  assert.equal(detectBrowserKind({ userAgent: FIREFOX_IOS }), "ios-other");
  assert.equal(detectBrowserKind({ userAgent: CHROME_IOS }), "ios-other");
  assert.equal(detectBrowserKind({ userAgent: IPHONE }), "ios-safari");
  const steps = permissionSteps("ios-other", { audio: true, video: true }).join(" ");
  assert.match(steps, /Settings app.*Firefox \(or Chrome\).*Camera and Microphone \u203A On/);
  assert.match(steps, /come back to the call/);
});

test("failure classification: busy, missing, and denial stays a permission problem", () => {
  assert.equal(classifyMediaFailure({ name: "NotReadableError" }), "in_use");
  assert.equal(classifyMediaFailure({ name: "TrackStartError" }), "in_use");
  assert.equal(classifyMediaFailure({ name: "NotFoundError" }), "not_found");
  assert.equal(classifyMediaFailure({ audio: { name: "NotReadableError" }, video: null }), "in_use");
  assert.equal(classifyMediaFailure({ name: "Error", deviceErrors: { video: { name: "NotFoundError" } } }), "not_found");
  assert.equal(classifyMediaFailure({ name: "NotAllowedError" }), null);
  assert.equal(classifyMediaFailure({ audio: { name: "NotAllowedError" }, video: { name: "NotReadableError" } }), null);
  assert.equal(classifyMediaFailure(null), null);
  assert.equal(classifyMediaFailure({ name: "OverconstrainedError" }), null);
});

test("failure text is the agreed wording", () => {
  assert.match(DEVICE_FAILURE_TEXT.in_use, /being used by another app \(Zoom, Teams, WhatsApp\)\. Close it and tap Retry\./);
  assert.equal(DEVICE_FAILURE_TEXT.not_found, "No camera/microphone found. Check that it is connected.");
});

test("a busy device is a problem even when permission is granted; plain missing+granted is not", () => {
  const granted = { microphone: "granted", camera: "granted" };
  assert.equal(permissionProblem({ audioMissing: true, states: granted }).any, false);
  assert.equal(permissionProblem({ audioMissing: true, states: granted, failure: "in_use" }).any, true);
  assert.equal(permissionProblem({ states: granted, failure: "in_use" }).any, false);
});

test("noteMediaRequest: newest request decides, success clears", async () => {
  setMediaFailure(null);
  noteMediaRequest(Promise.reject(Object.assign(new Error("x"), { name: "NotReadableError" })));
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(getMediaFailure(), "in_use");
  noteMediaRequest(Promise.resolve({}), () => ({ audio: null, video: { name: "NotFoundError" } }));
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(getMediaFailure(), "not_found");
  noteMediaRequest(Promise.resolve({}), () => null);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(getMediaFailure(), null);
});

test("publish: the negotiated slot is used, never the placeholder the other side does not know", async () => {
  const placeholder = Object.assign(fakeTransceiver("video", { direction: "sendrecv" }), { mid: null });
  const negotiated = Object.assign(fakeTransceiver("video", { direction: "recvonly" }), { mid: "1" });
  const track = fakeTrack("video");
  const out = await publishLocalTrack(fakePc([placeholder, negotiated]), track, {});
  assert.deepEqual(out, { action: "useIdleTransceiver", needsNegotiation: true });
  assert.equal(negotiated.sender.track, track);
  assert.equal(placeholder.sender.track, null);
});

test("publish: a track already stuck on the placeholder is moved to the negotiated slot", async () => {
  const placeholder = Object.assign(fakeTransceiver("audio", { senderTrack: fakeTrack("audio"), direction: "sendrecv" }), { mid: null });
  const negotiated = Object.assign(fakeTransceiver("audio", { direction: "recvonly" }), { mid: "0" });
  const track = fakeTrack("audio");
  await publishLocalTrack(fakePc([placeholder, negotiated]), track, {});
  assert.equal(negotiated.sender.track, track);
  assert.equal(placeholder.sender.track, null);
});

test("a camera ended by a refused microphone is asked for again", async () => {
  const track = (readyState) => ({ kind: "video", readyState });
  const dead = track("ended");
  const fresh = track("live");
  const tracks = [dead];
  const stream = { getVideoTracks: () => tracks.slice(), removeTrack: (t) => tracks.splice(tracks.indexOf(t), 1), addTrack: (t) => tracks.push(t) };
  const gum = async () => ({ getTracks: () => [fresh] });
  assert.equal(await reviveCameraAfterMicDenial(stream, new Error("denied"), gum, true, 0), true);
  assert.deepEqual(tracks, [fresh]);
  assert.equal(stream.cameraEndedAfterMicDenial, true);
  assert.equal(await reviveCameraAfterMicDenial(stream, null, gum, true, 0), false);
  assert.equal(await reviveCameraAfterMicDenial(stream, new Error("denied"), gum, true, 0), false);
});
