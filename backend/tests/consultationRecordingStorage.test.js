// Consultation recording: storage, settings and input checks. No database needed.
const { test, describe, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { installFakeS3 } = require("./helpers/fakeRecordingS3");

const fake = installFakeS3();
const storage = require("../services/consultationRecording/storage");
const { readConfig, PART_BYTES } = require("../services/consultationRecording/config");
const { normalizeMimeType, RecordingError } = require("../services/consultationRecording/recordingService");

const MB = 1024 * 1024;

describe("consultation recording settings", () => {
  test("off unless CONSULTATION_RECORDING_ENABLED is exactly true; notice on unless switched off", () => {
    assert.deepEqual(readConfig({}), { enabled: false, notice: true, prefix: "recordings" });
    assert.equal(readConfig({ CONSULTATION_RECORDING_ENABLED: "1" }).enabled, false);
    assert.equal(readConfig({ CONSULTATION_RECORDING_ENABLED: " TRUE " }).enabled, true);
    assert.equal(readConfig({ CONSULTATION_RECORDING_NOTICE: "false" }).notice, false);
    assert.equal(readConfig({ CONSULTATION_RECORDING_PREFIX: "/rec/" }).prefix, "rec");
  });

  test("only webm and mp4 recordings are accepted", () => {
    assert.deepEqual(normalizeMimeType("video/webm;codecs=vp8,opus"), { mimeType: "video/webm", ext: "webm" });
    assert.deepEqual(normalizeMimeType("VIDEO/MP4"), { mimeType: "video/mp4", ext: "mp4" });
    for (const bad of ["", "text/html", "video/x-matroska", null]) {
      assert.throws(() => normalizeMimeType(bad), RecordingError);
    }
  });
});

describe("consultation recording storage", () => {
  beforeEach(() => {
    fake.state.objects.clear();
    fake.state.calls.length = 0;
    fake.state.aborted.length = 0;
    fake.state.failGetKeys.clear();
  });

  test("keys keep each call and part apart, pieces sort in order", () => {
    assert.equal(storage.chunkKey("direct", "abc", 2, 7), "recordings/direct/abc/seg-2/chunk-000007");
    assert.equal(storage.finalKey("appointment", "x1", 1, "webm"), "recordings/appointment/x1/part-1.webm");
    assert.equal(storage.recordingPrefix("direct", "abc"), "recordings/direct/abc/");
  });

  test("every stored piece is encrypted at rest", async () => {
    await storage.putChunk("recordings/t/1", Buffer.from("abc"));
    const put = fake.state.calls.find((c) => c.name === "PutObjectCommand");
    assert.equal(put.sse, "AES256");
  });

  test("pieces are joined end to end, in the order given, in parts of at least the S3 minimum", async () => {
    const keys = [];
    const expected = [];
    for (let i = 0; i < 7; i += 1) {
      const key = `recordings/t/chunk-${i}`;
      const data = Buffer.alloc(3 * MB, i + 1);
      fake.state.objects.set(key, data);
      keys.push(key);
      expected.push(data);
    }
    const bytes = await storage.joinChunks(keys, "recordings/t/part-1.webm", "video/webm");
    const joined = fake.state.objects.get("recordings/t/part-1.webm");
    assert.equal(bytes, 21 * MB);
    assert.ok(joined.equals(Buffer.concat(expected)));
    const parts = fake.state.calls.filter((c) => c.name === "UploadPartCommand").length;
    assert.equal(parts, 3); // 9 MB + 9 MB + 3 MB: every part but the last is at least PART_BYTES
    assert.ok(PART_BYTES >= 5 * MB);
    const create = fake.state.calls.find((c) => c.name === "CreateMultipartUploadCommand");
    assert.equal(create.sse, "AES256");
  });

  test("a failed read aborts the upload and leaves no joined file", async () => {
    fake.state.objects.set("a", Buffer.from("1"));
    fake.state.objects.set("b", Buffer.from("2"));
    fake.state.failGetKeys.add("b");
    await assert.rejects(storage.joinChunks(["a", "b"], "out.webm", "video/webm"), /S3 read failed/);
    assert.equal(fake.state.objects.has("out.webm"), false);
    assert.equal(fake.state.aborted.length, 1);
  });

  test("nothing to join creates nothing", async () => {
    assert.equal(await storage.joinChunks([], "out.webm", "video/webm"), 0);
    assert.equal(fake.state.calls.length, 0);
  });
});
