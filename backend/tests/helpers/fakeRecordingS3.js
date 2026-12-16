// An in-memory stand-in for the S3 calls consultation recording makes (services/consultationRecording/storage.js).
// Install it with installFakeS3() BEFORE requiring anything that loads config/s3.
const path = require("node:path");

function createFakeS3() {
  const state = {
    objects: new Map(), // key -> Buffer
    uploads: new Map(), // uploadId -> { key, parts: Map(partNumber -> Buffer) }
    aborted: [],
    failGetKeys: new Set(),
    calls: [],
    nextUploadId: 1,
  };

  async function send(command) {
    const name = command.constructor.name;
    const input = command.input;
    state.calls.push({ name, key: input.Key, sse: input.ServerSideEncryption });
    switch (name) {
      case "PutObjectCommand":
        state.objects.set(input.Key, Buffer.from(input.Body));
        return {};
      case "GetObjectCommand": {
        if (state.failGetKeys.has(input.Key)) throw new Error("S3 read failed");
        const data = state.objects.get(input.Key);
        if (!data) {
          const err = new Error("NoSuchKey");
          err.name = "NoSuchKey";
          throw err;
        }
        return { Body: { transformToByteArray: async () => new Uint8Array(data) } };
      }
      case "DeleteObjectsCommand":
        for (const { Key } of input.Delete.Objects) state.objects.delete(Key);
        return {};
      case "ListObjectsV2Command":
        return {
          Contents: [...state.objects.keys()].filter((k) => k.startsWith(input.Prefix)).map((Key) => ({ Key })),
          IsTruncated: false,
        };
      case "CreateMultipartUploadCommand": {
        const id = `up-${state.nextUploadId++}`;
        state.uploads.set(id, { key: input.Key, parts: new Map(), sse: input.ServerSideEncryption });
        return { UploadId: id };
      }
      case "UploadPartCommand":
        state.uploads.get(input.UploadId).parts.set(input.PartNumber, Buffer.from(input.Body));
        return { ETag: `"etag-${input.PartNumber}"` };
      case "CompleteMultipartUploadCommand": {
        const up = state.uploads.get(input.UploadId);
        const ordered = input.MultipartUpload.Parts.map((p) => up.parts.get(p.PartNumber));
        state.objects.set(input.Key, Buffer.concat(ordered));
        state.uploads.delete(input.UploadId);
        return {};
      }
      case "AbortMultipartUploadCommand":
        state.aborted.push(input.UploadId);
        state.uploads.delete(input.UploadId);
        return {};
      default:
        throw new Error(`fake S3: unexpected ${name}`);
    }
  }

  return { state, client: { send } };
}

function installFakeS3() {
  const fake = createFakeS3();
  const file = require.resolve(path.join(__dirname, "..", "..", "config", "s3"));
  require.cache[file] = {
    id: file,
    filename: file,
    loaded: true,
    exports: { s3Client: fake.client, getBucketName: () => "test-bucket" },
  };
  return fake;
}

module.exports = { createFakeS3, installFakeS3 };
