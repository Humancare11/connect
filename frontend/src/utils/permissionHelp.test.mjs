import test from "node:test";
import assert from "node:assert/strict";
import {
  permissionHelpEnabled, detectBrowserKind, permissionSteps, missingLabel, permissionProblem,
  watchMediaPermissions, createAutoRetryGate, markAutoJoin, consumeAutoJoin,
  createSilenceWatch, audioPacketsReceived,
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

test("steps name the right menus", () => {
  assert.match(permissionSteps("ios-safari").join(" "), /aA.*Website Settings.*Settings \u2192 Safari/s);
  assert.match(permissionSteps("android-chrome").join(" "), /lock icon.*Permissions/s);
  assert.match(permissionSteps("desktop-chromium").join(" "), /Always allow/);
  assert.ok(permissionSteps("nope").length > 0);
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
  const steps = permissionSteps("ios-other").join(" ");
  assert.match(steps, /Settings app/);
  assert.match(steps, /Camera and Microphone to On/);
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
