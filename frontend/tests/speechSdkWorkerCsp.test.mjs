// The live transcript's Azure Speech SDK (1.53.0) runs its own setTimeout inside a worker that it starts from a data: URL
// (node_modules/microsoft-cognitiveservices-speech-sdk/distrib/lib/src/common/Timeout.js). The page's Content-Security-Policy must
// allow that worker. Without "worker-src ... data:" the browser refuses it WITHOUT any error the SDK can see: the worker object exists,
// its timers just never fire. ServiceRecognizerBase.sendAudio() sends the first 5 s of audio at once; after that, the first time it has
// to wait before a send it calls "await this.delay()" and never comes back. The audio stops, and the translation with it, until the app
// starts a new recognizer (a retry or the watchdog), which gets the same again.
// The browser proof is tests/e2e/speechSdkCsp (npm run test:e2e:sdk-csp, on the production build).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const html = read("../index.html");
const metas = [...html.matchAll(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/g)];
const csp = metas[0]?.[1] || "";
const directive = (name) => csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name)?.slice(1);

test("index.html has exactly one Content-Security-Policy", () => {
  assert.equal(metas.length, 1, "a second CSP would be enforced too, and the stricter one wins");
});

test("worker-src allows the Speech SDK's data: timer worker (and our own worker files)", () => {
  const workerSrc = directive("worker-src");
  assert.ok(workerSrc, "worker-src is missing: workers fall back to script-src, which has no data:, so the SDK's timers never fire");
  assert.ok(workerSrc.includes("data:"), "worker-src lost data:: the Speech SDK's timer worker is blocked and translation stalls after 5 s of audio");
  assert.ok(workerSrc.includes("'self'"), "worker-src lost 'self': the consultation recorder's tickWorker.js is blocked");
});

test("only workers get data:, scripts do not", () => {
  const scriptSrc = directive("script-src") || [];
  assert.equal(scriptSrc.includes("data:"), false);
  assert.equal(scriptSrc.includes("blob:"), false);
});

test("the Speech SDK still starts its timer worker from a data: URL (if this changes, check worker-src again)", () => {
  const timeout = read("../node_modules/microsoft-cognitiveservices-speech-sdk/distrib/lib/src/common/Timeout.js");
  assert.match(timeout, /"data:text\/javascript;base64,"/);
  assert.match(timeout, /new Worker\(workerUrl\)/);
});
