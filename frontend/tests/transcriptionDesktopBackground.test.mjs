// TRANSCRIPT_DESKTOP_BACKGROUND: a hidden DESKTOP tab keeps translating while its audio flows; phones keep today's behaviour; every timer is
// also driven by the arriving audio, so a hidden tab's slowed-down timers keep their time. Run: node --test tests/transcriptionDesktopBackground.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { isMobileDevice } from "../src/features/translation/deviceKind.js";
import { createPulsedTimers } from "../src/features/translation/pulsedTimers.js";
import { createClock } from "./helpers/fakeClock.mjs";
import { translatingSide, startSide, DESKTOP_UA, ANDROID_UA } from "./helpers/engineHarness.mjs";

const ON = { backgroundPause: true, desktopBackground: true, steadyRealVoice: true };

test("device kind: desktop browsers are desktop; phones, tablets, iPadOS-as-Mac and anything unknown are mobile (the safe side)", () => {
  assert.equal(isMobileDevice({ userAgent: DESKTOP_UA }), false);
  assert.equal(isMobileDevice({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15", maxTouchPoints: 0 }), false);
  assert.equal(isMobileDevice({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15", maxTouchPoints: 5 }), true, "iPad");
  assert.equal(isMobileDevice({ userAgent: ANDROID_UA }), true);
  assert.equal(isMobileDevice({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148" }), true);
  assert.equal(isMobileDevice({ userAgent: DESKTOP_UA, userAgentData: { mobile: true } }), true);
  assert.equal(isMobileDevice(null), true);
  assert.equal(isMobileDevice({ userAgent: "" }), true);
});

test("pulsed timers: a due timer fires on the next audio chunk even if the browser holds its own timer back; it fires once", async () => {
  const clock = createClock(0);
  const held = (fn, ms) => clock.setTimer(fn, Math.max(ms, 60000)); // a hidden tab: every timer held back to a minute
  const p = createPulsedTimers({ setTimer: held, clearTimer: clock.clearTimer, now: clock.perf });
  let fired = 0;
  p.setTimer(() => { fired += 1; }, 500);
  await clock.advance(400); p.pulse();
  assert.equal(fired, 0, "not due yet");
  await clock.advance(200); p.pulse();
  assert.equal(fired, 1, "due: fired by the audio");
  await clock.advance(60000);
  assert.equal(fired, 1, "the held-back browser timer does not fire it again");
  const id = p.setTimer(() => { fired += 1; }, 100);
  p.clearTimer(id);
  await clock.advance(200); p.pulse(); await clock.advance(60000);
  assert.equal(fired, 1, "cleared");
  assert.equal(p.size(), 0);
});

test("1: desktop, tab hidden while the audio flows: NOT paused, the other side is not told 'backgrounded', the real voice stays muted, voice still spoken", async () => {
  const t = await translatingSide({ features: ON });
  t.engine.setCallConnected(true);
  t.doc.go("hidden");
  await t.talk(5000);
  assert.equal(t.st().translationPaused, null);
  assert.ok(!t.sent("tr-status").some((m) => m.status === "backgrounded"));
  assert.equal(t.muted(), true, "real voice still muted");
  t.caption();
  await t.talk(300);
  assert.ok(t.audio.bufferSources.some((s) => s.started), "the translated voice played in the hidden tab");
  await t.talk(61000); // a health line while the audio still flows
  const h = t.lastHealth();
  assert.deepEqual([h.tabHid, h.bgPause], [1, 0]);
});

test("1: desktop, hidden AND the audio really stops: paused ('backgrounded' told, real voice back); the audio flowing again resumes it", async () => {
  const t = await translatingSide({ features: ON });
  t.engine.setCallConnected(true);
  t.doc.go("hidden");
  await t.talk(1000);
  await t.tick(3500); // no chunks: the microphone pipeline reports a stall while hidden
  assert.equal(t.st().translationPaused, "background");
  assert.equal(t.sent("tr-status").at(-1).status, "backgrounded");
  await t.tick(3500); // (TRANSCRIPT_STEADY_REAL_VOICE: after the 3 s wait)
  assert.equal(t.muted(), false, "paused on my side: I hear the real voice");
  await t.talk(1500);
  assert.equal(t.st().translationPaused, null, "audio again: resumed by itself");
  await t.talk(1000);
  assert.equal(t.sent("tr-status").at(-1).status, "ok");
  const h = t.lastHealth() || (await t.health());
  assert.ok(h.bgPause >= 1);
});

test("1: a phone keeps today's behaviour: hidden = paused at once, even with the switch on", async () => {
  const t = await translatingSide({ features: ON, ua: ANDROID_UA });
  t.doc.go("hidden");
  await t.talk(500);
  assert.equal(t.st().translationPaused, "background");
});

test("1: switch off: a hidden desktop tab pauses at once (the old behaviour)", async () => {
  const t = await translatingSide({ features: { backgroundPause: true } });
  t.doc.go("hidden");
  await t.talk(500);
  assert.equal(t.st().translationPaused, "background");
});

test("1: timer throttling in a hidden tab: with every browser timer held back to a minute, the heartbeat still goes out every few seconds while audio flows (switch on); not without it", async () => {
  const run = async (features) => {
    const t = await startSide({ features, slowTimers: 60000 });
    t.engine.setCallConnected(true);
    await t.talk(1000);
    const before = t.sent("tr-status").length;
    await t.talk(20000);
    return t.sent("tr-status").length - before;
  };
  const on = await run(ON);
  const off = await run({ backgroundPause: true });
  assert.ok(on >= 4, `heartbeats in 20 s with the switch on: ${on}`);
  assert.ok(off <= 1, `heartbeats in 20 s with the switch off: ${off}`);
});
