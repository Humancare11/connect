// The Speech SDK's timers under the page's real Content-Security-Policy, on the PRODUCTION BUILD (dist/, served like Render by
// scripts/serve-dist.mjs, with render.yaml's headers).
//
// Why this test exists: Speech SDK 1.53.0 runs its setTimeout in a worker started from a data: URL (common/Timeout.js). With no
// worker-src in the CSP, workers fall back to script-src, which has no data:, so Chrome blocks the worker. Nothing throws; its timers
// just never fire. ServiceRecognizerBase.sendAudio() sends the first 5 s of audio at once; after that, the first time it has to wait
// before a send, it calls "await this.delay()" and never comes back. With a live microphone that can be a few seconds later or much
// later (a send only waits when chunks come in a burst), so the translation stops at a random point and comes back only when the app
// starts a new recognizer (a retry or the watchdog). This test pushes 20 s of audio at once, so the stall is always at exactly 5 s.
//
// Why the earlier tests missed it:
//   • Unit tests run in Node. Node has no Worker, so the SDK uses the normal setTimeout there.
//   • tests/e2e/transcription and the browser soak run on the Vite dev server with harness pages that have NO CSP, and (except
//     soak --azure) they swap the SDK for tests/e2e/transcription/harness/fakeSpeechSdk.mjs, so the SDK's timer worker never ran.
//   • The call e2e suite (repo e2e/) does load index.html with the CSP, but never starts the real SDK (no Azure key there).
//   • The CSP tests (recordingCsp, currencyWiringStatic) only read the directives they care about.
//   • Short manual tries look fine: the first seconds always get through, so captions start and only later stop.
//
// What this test proves, in real Chromium on dist/:
//   1. every built page carries exactly one CSP, with worker-src 'self' data:, and no CSP header is added by the server config
//   2. a data: worker's timers fire (20 of 20), as the SDK's do
//   3. the REAL bundled SDK (dist/assets/…speech.sdk…js) keeps streaming audio past its first 5 s to a fake speech service, and the page
//      reports no CSP violation for it
//   4. control: the same page with worker-src taken out shows the bug (0 timers, audio stuck at 5 s, a worker-src violation), so a pass
//      above means something
//
// Run from frontend/:  npm run build:prod        (PRERENDER_SKIP_API=1 if the API is not running; only static pages are needed here)
//                      npm run test:e2e:sdk-csp
// Needs Chromium (npx playwright install chromium-headless-shell, or CHROME_PATH). Takes well under a minute.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { findBrowser } from "../adminAppointments/helpers.mjs";
import { startFakeSpeechService } from "./fakeSpeechService.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, "..", "..", "..");
const dist = path.join(frontendRoot, "dist");
const require = createRequire(import.meta.url);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const BYTES_PER_SECOND = 32000; // 16 kHz, 16-bit, mono: the SDK's default push-stream format
const FIXED = "worker-src 'self' data:; ";

// The bundled SDK chunk: the one asset that holds the SDK's data: timer worker.
function findSdkChunk() {
  const assets = path.join(dist, "assets");
  if (!fs.existsSync(assets)) return null;
  return fs.readdirSync(assets).filter((f) => f.endsWith(".js"))
    .find((f) => fs.readFileSync(path.join(assets, f), "utf8").includes("data:text/javascript;base64,")) || null;
}
const sdkChunk = findSdkChunk();
const noBuild = sdkChunk ? "" : "no production build with the Speech SDK in dist/: run npm run build:prod first";

let chromium;
let browserPath = null;
let noBrowser = "";
try {
  ({ chromium } = require("playwright-core"));
  browserPath = findBrowser();
  if (!browserPath) noBrowser = "no Chromium found (npx playwright install chromium-headless-shell, or set CHROME_PATH)";
} catch (error) {
  noBrowser = `missing dependency: ${String(error.message).split("\n")[0]}`;
}

const cspOf = (html) => [...html.matchAll(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/g)].map((m) => m[1]);
const directive = (csp, name) => csp.split(";").map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name)?.slice(1);

describe("the production build's pages carry one CSP that allows the SDK's worker", { skip: noBuild || false }, () => {
  test("every built HTML page: exactly one CSP, worker-src 'self' data:, script-src without data:", () => {
    const pages = [];
    const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith(".html")) pages.push(p); } };
    walk(dist);
    assert.ok(pages.some((p) => p.endsWith(`${path.sep}200.html`)), "dist/200.html (the page /video-call gets) is missing");
    const bad = [];
    for (const p of pages) {
      const csps = cspOf(fs.readFileSync(p, "utf8"));
      const worker = csps.length === 1 ? directive(csps[0], "worker-src") || [] : [];
      const script = csps.length === 1 ? directive(csps[0], "script-src") || [] : [];
      if (csps.length !== 1 || !worker.includes("data:") || !worker.includes("'self'") || script.includes("data:")) bad.push(`${path.relative(dist, p)} (${csps.length} CSP)`);
    }
    assert.deepEqual(bad.slice(0, 10), [], `${bad.length} of ${pages.length} pages have a wrong or missing CSP`);
  });

  test("no server config adds a second CSP as a header", () => {
    assert.doesNotMatch(fs.readFileSync(path.join(frontendRoot, "render.yaml"), "utf8"), /Content-Security-Policy/i);
    const nginx = path.join(frontendRoot, "..", "deploy", "nginx-uat.conf.example");
    if (fs.existsSync(nginx)) assert.doesNotMatch(fs.readFileSync(nginx, "utf8"), /add_header\s+Content-Security-Policy/i);
  });
});

describe("the SDK's audio pacing depends on its timers (Node, no browser)", () => {
  const run = (mode) => JSON.parse(execFileSync(process.execPath, [path.join(here, "sdkAudioFlow.node.mjs"), mode], { cwd: frontendRoot, encoding: "utf8", timeout: 30000 }).trim().split("\n").at(-1));

  test("working timers: audio keeps flowing past the first 5 s", () => {
    const r = run("ok");
    assert.ok(r.audioSeconds > 7, `only ${r.audioSeconds} s of audio reached the service`);
  });

  test("a timer worker that never answers (what the CSP did): audio stops at exactly 5 s", () => {
    const r = run("stalled");
    assert.equal(r.connections, 1);
    assert.ok(r.audioSeconds >= 4.9 && r.audioSeconds <= 5.1, `expected the 5 s fast lane only, got ${r.audioSeconds} s`);
  });
});

describe("in Chromium on dist/ served like Render: the real bundled SDK's timers fire", { skip: noBuild || noBrowser || false }, () => {
  let service;
  let server;
  let serverLog = "";
  let browser;
  let base;
  let port;

  const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => resolve(p)); }); });

  before(async () => {
    service = await startFakeSpeechService();
    port = await freePort();
    base = `http://127.0.0.1:${port}`;
    // serve-dist proxies /api and every websocket upgrade to API_TARGET: here that is the fake speech service, so the SDK's websocket is
    // same-origin (allowed by connect-src 'self') and nothing in the CSP has to change for the test.
    server = spawn(process.execPath, [path.join(frontendRoot, "scripts", "serve-dist.mjs")], {
      cwd: frontendRoot,
      env: { ...process.env, PORT: String(port), DIST_DIR: dist, API_TARGET: `http://127.0.0.1:${service.port}` },
      stdio: ["ignore", "pipe", "pipe"],
    });
    server.stdout.on("data", (d) => { serverLog += d; });
    server.stderr.on("data", (d) => { serverLog += d; });
    for (let i = 0; i < 100; i += 1) {
      try { if ((await fetch(`${base}/video-call`)).ok) break; } catch { /* not up yet */ }
      await sleep(100);
    }
    // Recent Chrome's Local Network Access check blocks the page's ws://127.0.0.1 connection to the fake speech service in the control
    // case (the page rewritten by context.route). Test-only switch, so the control can reach the service; nothing in the app changes.
    browser = await chromium.launch({
      executablePath: browserPath,
      headless: true,
      args: ["--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets"],
    });
  });

  after(async () => {
    await browser?.close();
    server?.kill();
    await service?.close();
  });

  // One fresh page on /video-call (the call page). With oldCsp, every HTML document is served with worker-src taken out: the CSP as it
  // was before the fix.
  async function runCase({ oldCsp }) {
    Object.assign(service.stats, { connections: 0, textMessages: [], audioMessages: 0, audioBytes: 0, firstAudioAt: 0, lastAudioAt: 0 });
    const context = await browser.newContext();
    await context.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (e) => window.__cspViolations.push({ directive: e.effectiveDirective, blocked: String(e.blockedURI).slice(0, 40), source: e.sourceFile }));
    });
    let rewritten = 0;
    if (oldCsp) {
      await context.route("**/*", async (route) => {
        if (route.request().resourceType() !== "document") return route.continue();
        const response = await route.fetch();
        const body = await response.text();
        if (body.includes(FIXED)) rewritten += 1;
        return route.fulfill({ response, body: body.replace(FIXED, "") });
      });
    }
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text().slice(0, 200)); });
    try {
      const response = await page.goto(`${base}/video-call`, { waitUntil: "load" });
      const headerCsp = response.headers()["content-security-policy"];
      const metaCsps = await page.evaluate(() => [...document.querySelectorAll('meta[http-equiv="Content-Security-Policy"]')].map((m) => m.content));

      // 2. A data: worker's timers (the same check as by hand in Chrome: 20 timers).
      const timers = await page.evaluate(async () => {
        let fired = 0;
        let threw = "";
        try {
          const worker = new Worker("data:text/javascript;base64," + btoa("onmessage=(e)=>setTimeout(()=>postMessage(e.data),10)"));
          worker.onmessage = () => { fired += 1; };
          for (let i = 0; i < 20; i += 1) worker.postMessage(i);
          await new Promise((resolve) => setTimeout(resolve, 1500));
          worker.terminate();
        } catch (error) { threw = String(error); }
        return { fired, threw };
      });

      // 3. The real SDK from the production bundle, streaming 20 s of silence to the fake service.
      await page.evaluate(async ({ chunk, endpoint }) => {
        const mod = await import(chunk);
        const sdk = mod.default || mod;
        const config = sdk.SpeechConfig.fromEndpoint(new URL(endpoint), "test-key");
        config.speechRecognitionLanguage = "en-US";
        const push = sdk.AudioInputStream.createPushStream();
        for (let i = 0; i < 200; i += 1) push.write(new ArrayBuffer(3200));
        const recognizer = new sdk.SpeechRecognizer(config, sdk.AudioConfig.fromStreamInput(push));
        window.__recognizer = recognizer;
        recognizer.startContinuousRecognitionAsync(() => {}, (error) => { window.__startError = String(error); });
      }, { chunk: `/assets/${sdkChunk}`, endpoint: `ws://127.0.0.1:${port}/socket.io/fake-speech` });
      await sleep(5000);
      const audioSeconds = service.stats.audioBytes / BYTES_PER_SECOND;
      const startError = await page.evaluate(() => window.__startError || "");
      const violations = await page.evaluate(() => window.__cspViolations);
      await page.evaluate(() => window.__recognizer?.close()).catch(() => {});
      return { headerCsp, metaCsps, timers, audioSeconds, connections: service.stats.connections, startError, violations, rewritten, consoleErrors };
    } finally {
      await context.close();
    }
  }

  test("fixed CSP: 20 of 20 timers fire, the SDK streams past 5 s, no CSP violation from the SDK", async () => {
    const r = await runCase({ oldCsp: false });
    const info = JSON.stringify({ ...r, serverLog: serverLog.slice(-500) }, null, 1);
    assert.equal(r.headerCsp, undefined, "the server sent a CSP header as well (a second policy)");
    assert.equal(r.metaCsps.length, 1, info);
    assert.ok(r.metaCsps[0].includes(FIXED.trim()), info);
    assert.equal(r.timers.threw, "", info);
    assert.equal(r.timers.fired, 20, info);
    assert.equal(r.connections >= 1, true, `the SDK never reached the fake service: ${info}`);
    assert.ok(r.audioSeconds > 7, `audio stopped at ${r.audioSeconds.toFixed(2)} s (the SDK's timers did not fire): ${info}`);
    const fromSdk = r.violations.filter((v) => v.directive === "worker-src" || v.blocked.startsWith("data"));
    assert.deepEqual(fromSdk, [], info);
  });

  test("control, CSP before the fix: no timer fires, audio stops at 5 s, Chrome reports the blocked worker", async () => {
    const r = await runCase({ oldCsp: true });
    const info = JSON.stringify(r, null, 1);
    assert.ok(r.rewritten >= 1, `the test could not take worker-src out of the page: ${info}`);
    assert.equal(r.metaCsps[0].includes("worker-src"), false, info);
    assert.equal(r.timers.fired, 0, info);
    assert.equal(r.connections >= 1, true, `the SDK never reached the fake service: ${info}`);
    assert.ok(r.audioSeconds >= 4.9 && r.audioSeconds <= 5.1, `expected the stall at 5 s, got ${r.audioSeconds.toFixed(2)} s: ${info}`);
    assert.ok(r.violations.some((v) => v.directive === "worker-src"), info);
  });
});
