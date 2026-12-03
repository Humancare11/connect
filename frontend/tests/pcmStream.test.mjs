// The streamed-voice player: header skipping, 16-bit samples across piece borders, the lead, stopping. Run: node --test tests/pcmStream.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import { createPcmStreamPlayer } from "../src/features/translation/pcmStream.js";

function fakeCtx() {
  const ctx = { currentTime: 0, destination: {}, created: [], sources: [] };
  ctx.createBuffer = (ch, length, rate) => { const data = new Float32Array(length); const b = { length, rate, data, getChannelData: () => data }; ctx.created.push(b); return b; };
  ctx.createBufferSource = () => { const s = { started: null, stopped: false, onended: null, connect() {}, start(at) { s.started = at; }, stop() { s.stopped = true; if (s.onended) s.onended(); }, finish() { if (s.onended) s.onended(); } }; ctx.sources.push(s); return s; };
  return ctx;
}
const header = () => { const h = new Uint8Array(44); h.set([0x52, 0x49, 0x46, 0x46], 0); h.set([0x57, 0x41, 0x56, 0x45], 8); h.set([0x64, 0x61, 0x74, 0x61], 36); return h; };
const samples = (values) => { const out = new Uint8Array(values.length * 2); const v = new DataView(out.buffer); values.forEach((x, i) => v.setInt16(i * 2, x, true)); return out; };
const cat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

test("the WAV header is skipped, even when it arrives in two pieces; samples become floats", async () => {
  const ctx = fakeCtx();
  const p = createPcmStreamPlayer({ ctx, leadMs: 0 });
  const h = header();
  p.push(h.subarray(0, 20));
  assert.equal(ctx.created.length, 0, "the header is not sound");
  p.push(cat(h.subarray(20), samples([16384, -16384, 0])));
  p.finish();
  assert.equal(ctx.created.length, 1);
  assert.deepEqual([...ctx.created[0].data], [0.5, -0.5, 0]);
  ctx.sources[0].finish();
  await p.done;
});

test("a 16-bit sample split across two pieces is joined, not shifted", async () => {
  const ctx = fakeCtx();
  const p = createPcmStreamPlayer({ ctx, leadMs: 0 });
  const all = cat(header(), samples([1000, -2000, 3000]));
  p.push(all.subarray(0, 44 + 3)); // one whole sample and one odd byte
  p.push(all.subarray(44 + 3));
  p.finish();
  const got = ctx.created.flatMap((b) => [...b.data].map((x) => Math.round(x * 32768)));
  assert.deepEqual(got, [1000, -2000, 3000]);
  ctx.sources.forEach((s) => s.finish());
  await p.done;
});

test("audio that is not a WAV is played from its first byte", () => {
  const ctx = fakeCtx();
  const p = createPcmStreamPlayer({ ctx, leadMs: 0 });
  p.push(samples([8192, 8192, 8192, 8192]));
  p.finish();
  assert.equal(ctx.created[0].length, 4);
});

test("sound starts only after the lead is ready (or at the end), and the pieces are scheduled back to back", () => {
  const ctx = fakeCtx();
  const p = createPcmStreamPlayer({ ctx, sampleRate: 24000, leadMs: 100 }); // 2400 samples
  p.push(cat(header(), samples(new Array(1000).fill(1))));
  assert.equal(ctx.sources.length, 0, "not enough yet");
  p.push(samples(new Array(1500).fill(1)));
  assert.equal(ctx.sources.length, 1, "2500 samples: the lead is reached");
  p.push(samples(new Array(2400).fill(1)));
  assert.equal(ctx.sources.length, 2);
  assert.ok(Math.abs(ctx.sources[1].started - (ctx.sources[0].started + 2500 / 24000)) < 1e-9, "the next piece starts exactly where the last one ends");
  const short = createPcmStreamPlayer({ ctx: fakeCtx(), leadMs: 100 });
  short.push(cat(header(), samples([1, 2, 3])));
  short.finish();
  assert.equal(short.started, true, "a very short sentence still plays at the end");
});

test("stop cuts everything at once, and later pieces are ignored", async () => {
  const ctx = fakeCtx();
  let ended = 0;
  const p = createPcmStreamPlayer({ ctx, leadMs: 0, onEnd: () => { ended += 1; } });
  p.push(cat(header(), samples(new Array(100).fill(1))));
  p.stop();
  await p.done;
  assert.equal(ctx.sources[0].stopped, true);
  p.push(samples([1, 2, 3]));
  assert.equal(ctx.sources.length, 1, "nothing new after stop");
  assert.equal(ended, 1);
});

test("done settles when the last piece has finished playing, and the first sound is reported once", async () => {
  const ctx = fakeCtx();
  let first = 0;
  const p = createPcmStreamPlayer({ ctx, leadMs: 0, onFirstSound: () => { first += 1; } });
  p.push(cat(header(), samples([1, 2])));
  p.push(samples([3, 4]));
  p.finish();
  let settled = false;
  p.done.then(() => { settled = true; });
  ctx.sources[0].finish();
  await Promise.resolve();
  assert.equal(settled, false, "one piece is still playing");
  ctx.sources[1].finish();
  await p.done;
  assert.equal(first, 1);
});
