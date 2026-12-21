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
