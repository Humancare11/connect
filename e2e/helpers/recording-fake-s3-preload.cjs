// Preloaded into the e2e backend (NODE_OPTIONS=--require ...) by recording-combined.spec.js runs: every S3 call goes to
// an in-memory store, and finished recordings are copied to RECORDING_E2E_OUT so the spec can inspect them.
const fs = require("node:fs");
const path = require("node:path");

const out = process.env.RECORDING_E2E_OUT;
if (out && /server\.js$/.test(process.argv[1] || "")) {
  const backend = path.resolve(__dirname, "..", "..", "backend");
  const { createFakeS3 } = require(path.join(backend, "tests", "helpers", "fakeRecordingS3.js"));
  const { S3Client } = require(require.resolve("@aws-sdk/client-s3", { paths: [backend] }));
  const fake = createFakeS3();
  S3Client.prototype.send = (command) => fake.client.send(command);

  const written = new Set();
  fs.mkdirSync(out, { recursive: true });
  setInterval(() => {
    for (const [key, body] of fake.state.objects) {
      // Pieces (".../seg-N/...") are temporary; only the joined files are wanted.
      if (written.has(key) || key.includes("/seg-") || !/\.(webm|mp4)$/.test(key)) continue;
      written.add(key);
      fs.writeFileSync(path.join(out, key.replace(/\//g, "__")), body);
    }
  }, 500).unref();
}
