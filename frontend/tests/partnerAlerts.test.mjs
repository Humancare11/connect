// The spoken alerts of partner cases in the browser: the words, one voice per event, never two at the same time, and the
// partner's voice button. Run: node --test tests/partnerAlerts.test.mjs (from frontend/).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CLAIM_WINDOW_MS, createRegistrationVoice, REGISTRATION_PHRASE, VOICE_GAP_MS } from "../src/pages/admin/registrationVoice.js";
import { closeAlert, onAlert, PHRASES, shownAlerts, takeAlert } from "../src/pages/partnerPortal/alerts.js";

const src = (name) => fs.readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");
// speakAlone.js imports without a file ending, which only the bundler reads.
const { speakAlone } = await import(`data:text/javascript,${encodeURIComponent(src("utils/speakAlone.js").replace(/^import.*$/m, "const speakPhrase = () => false;"))}`);

// Tabs of one browser with one clock.
function browser(count) {
  let t = 0;
  const timers = [], spoken = [], tabs = [];
  for (let i = 0; i < count; i += 1) {
    tabs.push(createRegistrationVoice({
      tabId: `t${i}`, random: () => 0.5, now: () => t, clearTimer: (id) => { if (id) id.fn = () => {}; },
      setTimer: (fn, ms) => { const x = { at: t + ms, fn }; timers.push(x); return x; },
      post: (m) => tabs.forEach((o, j) => j !== i && o.handleTabMessage(m)),
      speak: (text, { onEnd }) => { spoken.push(text); timers.push({ at: t + 1000, fn: onEnd }); return true; },
    }));
  }
  const run = (ms) => { const end = t + ms; for (;;) { timers.sort((a, b) => a.at - b.at); if (!timers.length || timers[0].at > end) break; const x = timers.shift(); t = Math.max(t, x.at); x.fn(); } t = end; };
  return { tabs, spoken, run };
}

test("the words are exactly the ones asked for", () => {
  assert.deepEqual(PHRASES, {
    new: "New partner case received", price: "A doctor is assigned. Please approve the price", doctor: "A doctor is assigned",
    link: "The video link is ready", call: "The video call has started", finished: "The case is finished",
  });
});

test("three tabs hear one event: one voice, and a new patient waits for its turn", () => {
  const { tabs, spoken, run } = browser(3);
  tabs.forEach((v) => { v.handleEvent({ id: "e1" }, PHRASES.link); v.handleEvent({ id: "e1" }, PHRASES.link); });
  run(CLAIM_WINDOW_MS);
  assert.deepEqual(spoken, [PHRASES.link]);
  tabs.forEach((v) => v.handleEvent({ id: "p1" }));
  run(CLAIM_WINDOW_MS);
  assert.equal(spoken.length, 1);
  run(1000 + VOICE_GAP_MS);
  assert.deepEqual(spoken, [PHRASES.link, REGISTRATION_PHRASE]);
});

test("two tabs with different alerts never speak at the same time", async () => {
  let busy = 0, most = 0, last = Promise.resolve();
  const locks = { request: (name, run) => (last = last.then(run)) }, said = [];
  const speak = (text, { onEnd }) => { busy += 1; most = Math.max(most, busy); said.push(text); setTimeout(() => { busy -= 1; onEnd(); }, 15); return true; };
  const say = (text, options) => new Promise((onEnd) => { assert.equal(speakAlone(text, { onEnd, ...options }, { locks, speak }), true); });
  let on = true;
  const all = [say("one"), say("two"), say("three", { still: () => on })];
  on = false; // switched off while it was waiting
  await Promise.all(all);
  assert.deepEqual([said, most], [["one", "two"], 1]);
  assert.equal(speakAlone("x", {}, { locks: null, speak: () => false }), false); // no locks and no speech: no error
  await new Promise((onEnd) => speakAlone("x", { onEnd }, { locks, speak: () => false }));
});

test("the message has the case number, comes once, and tells the open page", () => {
  const heard = [], off = onAlert((a) => heard.push(a.type));
  const alert = { type: "link", id: "m1", caseId: "64b0", no: "HC-2026-000005" };
  assert.equal(takeAlert(alert, "partner"), true);
  assert.equal(takeAlert(alert, "partner"), false);
  assert.equal(takeAlert({ ...alert, id: "m2", type: "toString" }, "partner"), false);
  assert.equal(takeAlert(null, "partner"), false);
  assert.deepEqual(shownAlerts(), [{ id: "m1", text: "HC-2026-000005: the video link is ready", to: "/partner-dashboard/cases/64b0" }]);
  takeAlert({ ...alert, id: "m3", type: "new" }, "team");
  assert.equal(shownAlerts()[0].to, "/admin-dashboard/partner-cases/64b0");
  ["m1", "m3"].forEach(closeAlert);
  assert.deepEqual([heard, shownAlerts()], [["link", "new"], []]);
  off();
});

test("the voice button: on by default, kept after a logout, and off stops only the voice", async () => {
  const data = new Map();
  let stopped = 0;
  const storage = { getItem: (k) => data.get(k) ?? null, setItem(k, v) { data.set(k, v); this[k] = v; }, removeItem: (k) => data.delete(k), clear() { [...data.keys()].forEach((k) => delete this[k]); data.clear(); } };
  Object.assign(globalThis, { localStorage: storage, document: { cookie: "" }, window: { localStorage: storage, sessionStorage: { clear() {} }, speechSynthesis: { cancel: () => { stopped += 1; } }, addEventListener() {}, removeEventListener() {} } });
  const { voiceOn, setVoice } = await import("../src/pages/partnerPortal/voiceChoice.js"), { clearClientSession } = await import("../src/utils/session.js");
  assert.equal(voiceOn(), true);
  setVoice(false);
  assert.deepEqual([voiceOn(), stopped], [false, 1]);
  storage.setItem("other", "x");
  clearClientSession();
  assert.deepEqual([voiceOn(), storage.getItem("other")], [false, null]);
  setVoice(true);
  assert.equal(voiceOn(), true);
  // The message comes first and does not ask the button. Admins have no button.
  assert.match(src("pages/partnerPortal/partnerAlerts.js"), /takeAlert\(alert, 'partner'\) && voiceOn\(\)/);
  assert.ok(!/voiceChoice|VoiceButton/.test(src("pages/admin/AdminLayout.jsx") + src("pages/admin/useAdminRegistrationVoice.js") + src("pages/admin/livechat/LiveChatShell.jsx")));
  assert.match(src("pages/partnerPortal/Frame.jsx"), /team \? <div className="hp-header is-inside"><div className="hp-wrap">\{tabs\}<\/div><\/div>/);
});
