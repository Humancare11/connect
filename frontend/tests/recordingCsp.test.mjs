// The site's Content-Security-Policy (index.html) applies to consultation recording: a blob: worker is refused there
// (which froze the recorded picture), and the admin's player needs to load the recording from S3.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const csp = read("../index.html").match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/)[1];
const directive = (name) => csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name)?.slice(1) || [];

test("the admin can play a recording from its S3 link", () => {
  // Our bucket's host only (the signed link's host), no wildcard. A different bucket or region needs a change here.
  assert.deepEqual(directive("media-src"), ["'self'", "https://hconnect-prod-files.s3.us-east-1.amazonaws.com"]);
});

test("the recorder's clock is a worker file from our own origin", () => {
  const src = read("../src/features/consultationRecording/consultationRecorder.js");
  assert.match(src, /new Worker\(new URL\("\.\/tickWorker\.js", import\.meta\.url\)/);
});
