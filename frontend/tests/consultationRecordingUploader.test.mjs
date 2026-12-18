import { test } from "node:test";
import assert from "node:assert/strict";
import { createChunkUploader, isFatalUploadError } from "../src/features/consultationRecording/chunkUploader.js";
import { pickRecordingMimeType, isRecordingSupported } from "../src/features/consultationRecording/consultationRecorder.js";

const blob = (size) => ({ size });
const noSleep = () => Promise.resolve();

test("uploads pieces in order, one at a time", async () => {
  const sent = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const up = createChunkUploader({
    sleep: noSleep,
    send: async (seq) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 2));
      sent.push(seq);
      inFlight -= 1;
    },
  });
  for (let i = 0; i < 5; i += 1) assert.equal(up.enqueue(i, blob(10)), true);
  await up.flush(1000);
  assert.deepEqual(sent, [0, 1, 2, 3, 4]);
  assert.equal(maxInFlight, 1);
  assert.equal(up.pendingBytes, 0);
});

test("retries a network failure and keeps the piece", async () => {
  let calls = 0;
  const delays = [];
  const up = createChunkUploader({
    sleep: (ms) => {
      delays.push(ms);
      return Promise.resolve();
    },
    retryDelaysMs: [5, 10],
    send: async () => {
      calls += 1;
      if (calls < 4) throw new Error("offline");
    },
  });
  up.enqueue(0, blob(1));
  await up.flush(1000);
  assert.equal(calls, 4);
  assert.deepEqual(delays, [5, 10, 10]);
  assert.equal(up.stopped, false);
});

test("gives up on a refusal and reports it once", async () => {
  const fatal = [];
  const up = createChunkUploader({
    sleep: noSleep,
    onFatal: (r) => fatal.push(r),
    send: async () => {
      const err = new Error("closed");
      err.response = { status: 409 };
      throw err;
    },
  });
  up.enqueue(0, blob(1));
  up.enqueue(1, blob(1));
  await up.flush(1000);
  assert.equal(up.stopped, true);
  assert.deepEqual(fatal, [{ code: "refused", status: 409 }]);
  assert.equal(up.enqueue(2, blob(1)), false);
});

test("stops when too much is waiting", async () => {
  const fatal = [];
  const up = createChunkUploader({
    maxQueueBytes: 100,
    onFatal: (r) => fatal.push(r),
    send: () => new Promise(() => {}),
  });
  assert.equal(up.enqueue(0, blob(60)), true);
  assert.equal(up.enqueue(1, blob(60)), false);
  assert.deepEqual(fatal, [{ code: "buffer_full" }]);
});

test("flush resolves after its timeout even if a send hangs", async () => {
  const up = createChunkUploader({ send: () => new Promise(() => {}) });
  up.enqueue(0, blob(1));
  const started = Date.now();
  await up.flush(30);
  assert.ok(Date.now() - started < 1000);
});

test("only client refusals are fatal", () => {
  for (const status of [400, 401, 403, 404, 409, 413]) assert.equal(isFatalUploadError({ response: { status } }), true);
  for (const status of [429, 500, 502, 503]) assert.equal(isFatalUploadError({ response: { status } }), false);
  assert.equal(isFatalUploadError(new Error("network")), false);
});

test("picks a recording format the browser supports", () => {
  const only = (types) => ({ isTypeSupported: (t) => types.includes(t) });
  assert.match(pickRecordingMimeType(only(["video/webm;codecs=vp8,opus", "video/webm"])), /^video\/webm/);
  assert.match(pickRecordingMimeType(only(["video/mp4"])), /^video\/mp4/);
  assert.equal(pickRecordingMimeType(only([])), "");
  assert.equal(pickRecordingMimeType(undefined), "");
});

test("a browser without MediaRecorder is not supported", () => {
  assert.equal(isRecordingSupported({}), false);
});
