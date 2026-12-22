// TRANSCRIPT_PEER_GONE_STOP: the other person has been gone 2 minutes -> my recognizer and the voice connection are stopped (no Azure
// session for nobody); started again the moment they are back. Run: node --test tests/transcriptionPeerGone.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { startSide } from "./helpers/engineHarness.mjs";

const ON = { peerGoneStop: true };
const open = (t) => t.sdk.log.recognizers.filter((r) => r.started && !r.closed).length;
const gaps = (t) => t.posts.filter((p) => p.url.endsWith("/transcript")).flatMap((p) => p.body.items).filter((i) => i.type === "gap");

test("the other person left: after 2 minutes my recognizer and the voice connection are stopped; when they are back it starts again, with a 'peer_absent' gap", async () => {
  const t = await startSide({ features: ON });
  t.engine.setReadLanguage("de");
  t.engine.setCallConnected(true);
  await t.talk(1000);
  const synth = t.sdk.log.synths.at(-1);
  t.engine.setCallConnected(false); // participant-left
  await t.tick(119000);
  assert.equal(open(t), 1, "1:59: still running (a reconnect may be under way)");
  await t.tick(1500);
  assert.equal(open(t), 0, "2:00: stopped");
  assert.equal(t.st().recognizerStatus, "stopped");
  assert.equal(synth.closed, true, "the voice connection is closed too");
  assert.equal(t.diag("recognizer stopped: the other person has been gone 2 minutes").length, 1);
  await t.tick(60000);
  assert.equal(open(t), 0, "stays stopped, nothing restarts it");
  t.engine.setCallConnected(true); // they are back
  await t.talk(500);
  assert.equal(open(t), 1, "started again at once");
  assert.equal(t.st().recognizerStatus, "running");
  await t.talk(3000);
  const g = gaps(t).find((x) => x.reason === "peer_absent");
  assert.ok(g && g.durationMs >= 60000, JSON.stringify(gaps(t).map((x) => x.reason)));
  const h = await t.health();
  assert.equal(h.goneStop, 1);
  assert.ok(h.goneSec >= 60 && h.goneSec <= 63, `stopped ${h.goneSec} s`);
});

test("back within 2 minutes (a reconnect): nothing is stopped", async () => {
  const t = await startSide({ features: ON });
  t.engine.setCallConnected(true);
  t.engine.setCallConnected(false);
  await t.tick(90000);
  t.engine.setCallConnected(true);
  await t.tick(90000);
  assert.equal(open(t), 1);
  assert.equal(t.diag("recognizer stopped: the other person has been gone 2 minutes").length, 0);
});

test("the other person never came: stopped after 2 minutes, started when they join", async () => {
  const t = await startSide({ features: ON });
  await t.tick(121000);
  assert.equal(open(t), 0);
  t.engine.setCallConnected(true);
  await t.tick(500);
  assert.equal(open(t), 1);
});

test("switch off: the recognizer keeps running however long the other person is gone (the old behaviour)", async () => {
  const t = await startSide({ features: {} });
  t.engine.setCallConnected(true);
  t.engine.setCallConnected(false);
  await t.tick(600000);
  assert.equal(open(t), 1);
});
