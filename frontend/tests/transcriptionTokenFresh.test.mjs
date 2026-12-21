// Phase B W2 / W3 (token): refresh 2 minutes before the end; an auth error restarts the recognizer with a fresh token at once;
// an ordinary reconnect reuses the valid token. Run: node --test tests/transcriptionTokenFresh.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createRecognizerController } from "../src/features/translation/recognizerController.js";
import { createTokenManager } from "../src/features/translation/tokenManager.js";
import { createClock, settle } from "./helpers/fakeClock.mjs";
import { createFakeSdk } from "./helpers/fakeSdk.mjs";

function setup(over = {}) {
  const clock = createClock();
  const sdk = createFakeSdk();
  const tokenCalls = [];
  const statuses = [];
  const ctl = createRecognizerController({
    sdk,
    getToken: async (force) => { tokenCalls.push(Boolean(force)); return { token: "tok-" + tokenCalls.length, region: "eastus" }; },
    attachSink: () => {}, onStatus: (s) => statuses.push(s),
    nowPerf: clock.perf, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5, ...over,
  });
  return { clock, sdk, ctl, tokenCalls, statuses, rec: () => sdk.log.recognizers.at(-1) };
}
const detect = { mode: "detect", candidates: ["en-IN", "hi-IN"], targets: ["en"] };

test("old behaviour (switches off): the first retry reuses the token, later retries force a fetch", async () => {
  const t = setup();
  await t.ctl.start(detect);
  t.rec().fail("connection lost", 4);
  await t.clock.advance(60000);
  t.rec().fail("connection lost", 4);
  await t.clock.advance(60000);
  assert.deepEqual(t.tokenCalls, [false, false, true]);
});

test("W2: Azure refuses the token (AuthenticationFailure or Forbidden): the very next session gets a fresh token", async () => {
  for (const code of [1, 8]) {
    const t = setup({ freshTokenOnAuthError: true, reuseTokenOnRetry: true });
    await t.ctl.start(detect);
    t.rec().fail("401 Unauthorized", code);
    await t.clock.advance(60000);
    assert.deepEqual(t.tokenCalls, [false, true], `error code ${code}`);
    assert.equal(t.statuses.at(-1), "running", "restarted by itself");
  }
});

test("W3: an ordinary reconnect (connection lost, again and again) reuses the valid token: no fetch each time", async () => {
  const t = setup({ freshTokenOnAuthError: true, reuseTokenOnRetry: true });
  await t.ctl.start(detect);
  for (let i = 0; i < 4; i++) { t.rec().fail("connection lost", 4); await t.clock.advance(60000); }
  assert.deepEqual(t.tokenCalls, [false, false, false, false, false]);
});

test("W2: the token is refreshed 2 minutes before it runs out when asked (the default stays 1 minute)", async () => {
  for (const [before, at] of [[undefined, 540000], [120000, 480000]]) {
    const clock = createClock(0);
    const fetched = [];
    const tm = createTokenManager({ fetchToken: async () => { fetched.push(clock.now()); return { token: "t" + fetched.length, region: "eastus", expiresInSeconds: 600 }; }, ...(before ? { refreshBeforeMs: before } : {}), now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
    await tm.getToken();
    await clock.advance(at - 1);
    await settle();
    assert.equal(fetched.length, 1);
    await clock.advance(2);
    await settle();
    assert.deepEqual(fetched, [0, at]);
    tm.stop();
  }
});

test("W2: the new token is handed to the OPEN recognizer session", async () => {
  const t = setup();
  await t.ctl.start(detect);
  t.ctl.updateToken("fresh-token");
  assert.equal(t.rec().authorizationToken, "fresh-token");
});

// ------------------------------------------------------------------------------------------------------------------ W3: 429 is never a silent permanent stop
import { httpError } from "./helpers/fakeClock.mjs";

function manager(answers, over = {}) {
  const clock = createClock(0);
  const fetched = [];
  const errors = [];
  const tm = createTokenManager({
    fetchToken: async () => { fetched.push(clock.now()); const a = answers.length ? answers.shift() : { token: "ok", region: "eastus", expiresInSeconds: 600 }; if (a instanceof Error) throw a; return a; },
    onRefreshError: (e) => errors.push(e), now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer, random: () => 0.5, ...over,
  });
  return { tm, clock, fetched, errors };
}

test("W3 (retryRefusals): a 429 appointment_cap is no longer a permanent stop; it is tried again after Retry-After", async () => {
  const { tm, clock, fetched } = manager([httpError(429, { code: "appointment_cap" }, { "retry-after": "30" })], { retryRefusals: true });
  await tm.getToken().catch(() => {});
  assert.equal(tm.isPermanentlyFailed(), false);
  assert.equal(tm.hasUsableToken(), false);
  await clock.advance(29000);
  assert.equal(fetched.length, 1);
  await clock.advance(1500);
  await settle();
  assert.equal(fetched.length, 2);
  assert.equal(tm.hasUsableToken(), true, "the second try got one");
  tm.stop();
});

test("W3 (retryRefusals): server errors in a row are retried with backoff (never more than 2 minutes apart) instead of stopping after 3", async () => {
  const { tm, clock, fetched } = manager(Array.from({ length: 8 }, () => httpError(502, { code: "azure_unreachable" })), { retryRefusals: true });
  await tm.getToken().catch(() => {});
  await clock.advance(20 * 60 * 1000);
  await settle();
  assert.equal(tm.isPermanentlyFailed(), false);
  assert.ok(fetched.length >= 9, "8 refusals, then the 9th try works (and later the normal refresh)");
  const gaps = fetched.slice(1, 9).map((t, i) => t - fetched[i]);
  assert.ok(gaps.every((g) => g <= 2 * 60 * 1000 * 1.2), String(gaps));
  assert.equal(tm.hasUsableToken(), true);
  tm.stop();
});

test("W3 (retryRefusals): a real refusal (403 not a participant, consent) still stops for good", async () => {
  const { tm } = manager([httpError(403, { code: "consent_required" })], { retryRefusals: true });
  await tm.getToken().catch(() => {});
  assert.equal(tm.isPermanentlyFailed(), true);
  assert.equal(tm.stats().permanentReason, "consent_required");
  tm.stop();
});

test("old behaviour (switch off): 429 appointment_cap stops for good", async () => {
  const { tm } = manager([httpError(429, { code: "appointment_cap" })]);
  await tm.getToken().catch(() => {});
  assert.equal(tm.isPermanentlyFailed(), true);
  tm.stop();
});

test("paused: the wording shown, and the real voice is never muted while paused", async () => {
  const { pausedText, PAUSED_RETRYING_TEXT, PAUSED_BACKGROUND_TEXT } = await import("../src/features/translation/uiModel.js");
  const { evaluateGuard } = await import("../src/features/translation/realVoiceGuard.js");
  assert.equal(pausedText("retrying"), "Translation paused, retrying…");
  assert.equal(pausedText("background"), "Translation paused (app in background)");
  assert.equal(pausedText(null), "");
  assert.ok(PAUSED_RETRYING_TEXT && PAUSED_BACKGROUND_TEXT);
  const ok = { readLang: "en", voiceEnabled: true, breakerTripped: false, phase: "running", recognizerStatus: "running", reconnecting: false, tokenFailed: false, audioState: "running", voiceFailed: false, peerStatus: "ok", peerSilent: false };
  assert.equal(evaluateGuard(ok).mute, true);
  for (const paused of ["retrying", "background"]) assert.deepEqual(evaluateGuard({ ...ok, paused }), { expected: true, mute: false, reason: `paused_${paused}`, showMessage: true });
});
