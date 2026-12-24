// The REAL video-call page (frontend/src/pages/VideoCall.jsx) with a doctor and a patient in two real Chromium browsers, against the REAL
// backend (node server.js + in-memory MongoDB + Socket.IO), with Chromium's fake camera and microphone. The call must connect
// with the transcription flags OFF (exactly as before) and ON.
// Run from frontend/:  npm run test:e2e:video-call     (E2E_SHOT_DIR=<dir> also saves screenshots; E2E_CALL_DEBUG=1 prints page logs)
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { findBrowser } from "../adminAppointments/helpers.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, "..", "..", "..");
const require = createRequire(import.meta.url);

let chromium;
let createServer;
let reactPlugin;
let tailwind;
let startStack;
let skipReason = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  reactPlugin = (await import("@vitejs/plugin-react")).default;
  tailwind = (await import("@tailwindcss/vite")).default;
  ({ startStack } = require("../../../../backend/tests/helpers/signalingStack.js"));
  if (!findBrowser()) skipReason = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) {
  skipReason = `missing dependency: ${String(error.message).split("\n")[0]}`;
}

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.once("error", reject);
  srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
});

function suite(label, flagOn, aloneOnly = false) {
  describe(`video call ${aloneOnly ? "doctor waits alone" : "connects"}: ${label}`, { skip: skipReason || false }, () => {
    let stack;
    let vite;
    let browser;
    let viteUrl;
    let doctorPage;
    let patientPage;
    const logs = { doctor: [], patient: [] };
    const emptyEnvDir = fs.mkdtempSync(path.join(os.tmpdir(), "hc-empty-env-")); // never read the developer's real .env files

    async function newPlayer(role) {
      const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, permissions: ["camera", "microphone"] });
      const login = role === "doctor" ? "/api/doctor/login" : "/api/auth/login";
      const res = await context.request.post(viteUrl + login, { data: stack.creds[role] });
      assert.equal(res.ok(), true, `${role} login failed: ${res.status()}`);
      const page = await context.newPage();
      const open = new Map(); // requests still unanswered, for the message when the page does not load
      page.on("request", (r) => open.set(r, Date.now()));
      page.on("requestfinished", (r) => open.delete(r));
      page.on("requestfailed", (r) => open.delete(r));
      page.openRequests = () => [...open].map(([r, at]) => `${Date.now() - at} ms ${r.url().slice(0, 200)}`);
      page.on("pageerror", (e) => logs[role].push("PAGEERROR " + e));
      page.on("console", (m) => {
        const text = m.text();
        if (process.env.E2E_CALL_DEBUG) console.log(`[${role}] ${m.type()}: ${text.slice(0, 300)}`);
        logs[role].push(`${m.type()}: ${text}`);
      });
      return page;
    }

    before(async () => {
      const vitePort = await freePort();
      viteUrl = `http://127.0.0.1:${vitePort}`;
      stack = await startStack({
        env: {
          FRONTEND_URL: viteUrl,
          CORS_ALLOWED_ORIGINS: viteUrl,
          TRANSCRIPTION_ENABLED: flagOn ? "true" : "false",
          AZURE_SPEECH_KEY: "dummy-key-not-used",
          AZURE_SPEECH_REGION: "eastus",
        },
      });
      vite = await createServer({
        configFile: false,
        root: frontendRoot,
        envDir: emptyEnvDir,
        logLevel: "silent",
        // Its own cache: Vite takes the other test harnesses' cache for this page's (its hash ignores `entries`), then has to bundle the
        // missing packages while the page loads.
        cacheDir: path.join(frontendRoot, "node_modules", ".vite-video-call"),
        optimizeDeps: { entries: ["index.html"] },
        plugins: [reactPlugin(), tailwind()],
        define: {
          "import.meta.env.VITE_API_URL": JSON.stringify(""),
          "import.meta.env.VITE_TRANSCRIPTION_ENABLED": JSON.stringify(flagOn ? "true" : "false"),
          __API_URL__: JSON.stringify(stack.baseUrl),
        },
        server: {
          port: vitePort,
          strictPort: true,
          host: "127.0.0.1",
          fs: { allow: [path.resolve(frontendRoot, "..")] },
          proxy: {
            "/api": { target: stack.baseUrl, changeOrigin: false },
            "/socket.io": { target: stack.baseUrl, changeOrigin: false, ws: true },
          },
        },
      });
      await vite.listen();
      browser = await chromium.launch({
        executablePath: findBrowser(),
        headless: true,
        args: [
          "--use-fake-ui-for-media-stream",
          "--use-fake-device-for-media-stream",
          "--autoplay-policy=no-user-gesture-required",
          "--disable-features=WebRtcHideLocalIpsWithMdns",
          // No test traffic may leave this machine: same rule as e2e/playwright.config.js. Every other host fails at once, also Google
          // Fonts: the page's load event waits for it, so a host that does not answer would fail this test.
          "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1, EXCLUDE [::1]",
        ],
      });
      doctorPage = await newPlayer("doctor");
      patientPage = await newPlayer("patient");
    });

    after(async () => {
      await browser?.close();
      await vite?.close();
      await stack?.stop();
      fs.rmSync(emptyEnvDir, { recursive: true, force: true });
    });

    // The remote audio element exists only for the other person's stream: live audio there = we are connected.
    const remoteAudio = () => {
      const a = document.querySelector("audio");
      const tracks = a && a.srcObject ? a.srcObject.getAudioTracks() : [];
      return { has: tracks.length > 0, live: tracks.some((t) => t.readyState === "live"), muted: a ? a.muted : null, volume: a ? a.volume : null };
    };

    if (aloneOnly) {
    test("the doctor opens the call FIRST and waits alone: the page finishes loading (no endless spinner), nothing stays pending", async () => {
      const lonely = await newPlayer("doctor"); // own browser context, closed again before the real call test
      const pending = new Map();
      lonely.on("request", (r) => pending.set(r, r.url()));
      lonely.on("requestfinished", (r) => pending.delete(r));
      lonely.on("requestfailed", (r) => pending.delete(r));
      await lonely.goto(`${viteUrl}/video-call/${stack.ids.appointmentId}?role=doctor`, { waitUntil: "load", timeout: 40000 }); // rejects if the load event never fires
      assert.equal(await lonely.evaluate(() => document.readyState), "complete");
      await new Promise((r) => setTimeout(r, 2000));
      // long-lived socket.io polling/websocket requests may be open; anything else still pending would keep the tab "loading"
      const stuck = [...pending.values()].filter((u) => !/\/socket\.io\//.test(u) && !/google|analytics|doubleclick/i.test(u));
      assert.deepEqual(stuck, []);
      await lonely.context().close();
    });


      test("the real microphone pipeline runs on an AudioWorklet in Chromium and delivers 16 kHz audio (no ScriptProcessor)", async () => {
        const page = await newPlayer("doctor");
        await page.goto(`${viteUrl}/`, { waitUntil: "domcontentloaded" });
        const result = await page.evaluate(async () => {
          const { createMicPipeline } = await import("/src/features/translation/micPipeline.js");
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const ctx = new AudioContext();
          await ctx.resume();
          let bytes = 0; let chunks = 0;
          const usedScriptProcessor = { n: 0 };
          const orig = ctx.createScriptProcessor.bind(ctx);
          ctx.createScriptProcessor = (...a) => { usedScriptProcessor.n += 1; return orig(...a); };
          const pipe = createMicPipeline({ ctx, stream, sink: (ab) => { bytes += ab.byteLength; chunks += 1; } });
          pipe.start();
          // The audio output of a headless browser can take several seconds to start (the context says "running" while its clock stands
          // still), so wait for the audio itself, at most 15 s, instead of a fixed time.
          const deadline = performance.now() + 15000;
          while (chunks < 5 && performance.now() < deadline) await new Promise((r) => setTimeout(r, 100));
          const stats = pipe.stats();
          const peak = pipe.recentPeak(3000);
          pipe.stop();
          return { chunks, bytes, worklet: stats.worklet, scriptProcessors: usedScriptProcessor.n, peak, rate: ctx.sampleRate };
        });
        assert.equal(result.worklet, true, JSON.stringify(result));
        assert.equal(result.scriptProcessors, 0);
        assert.ok(result.chunks >= 5, `chunks: ${JSON.stringify(result)}`);
        assert.ok(Math.abs(result.bytes - (result.chunks * 4096 * 16000) / result.rate * 2) < result.chunks * 8, "16 kHz 16-bit sizes");
        await page.context().close();
      });
      return;
    }

    test("doctor and patient connect, hear each other, and nothing has been muted", async () => {
      const id = stack.ids.appointmentId;
      // Not the load event: a person waiting alone has an empty remote video, which holds the load event back until the other person joins,
      // so waiting for it here before opening the doctor's page would wait forever whenever the call screen is up before the load event.
      for (const [page, role] of [[patientPage, "user"], [doctorPage, "doctor"]]) {
        await page.goto(`${viteUrl}/video-call/${id}?role=${role}`, { waitUntil: "domcontentloaded" }).catch(async (error) => {
          const waiting = page.openRequests().join("\n") || "(nothing)";
          const state = await Promise.race([
            page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0]; return JSON.stringify({ readyState: document.readyState, text: document.body?.innerText.slice(0, 200), sinceNavigationMs: Math.round(performance.now()), domReadyMs: Math.round(n?.domContentLoadedEventEnd || 0), resources: performance.getEntriesByType("resource").length }); }).catch((e) => `no answer: ${e.message}`),
            new Promise((resolve) => setTimeout(resolve, 3000, "the page does not answer (3 s)")),
          ]);
          throw new Error(`${error.message}\nSTILL WAITING FOR:\n${waiting}\nPAGE: ${state}\nLAST LOGS:\n${logs[role === "user" ? "patient" : role].slice(-15).join("\n")}`);
        });
      }
      const waitConnected = async (page, who) => {
        try {
          await page.waitForFunction(() => {
            const a = document.querySelector("audio");
            return Boolean(a && a.srcObject && a.srcObject.getAudioTracks().some((t) => t.readyState === "live"));
          }, null, { timeout: 60000 });
        } catch (error) {
          if (process.env.E2E_SHOT_DIR) {
            fs.mkdirSync(process.env.E2E_SHOT_DIR, { recursive: true });
            await page.screenshot({ path: path.join(process.env.E2E_SHOT_DIR, `call-${label.replace(/\W+/g, "-")}-${who}-FAILED.png`) });
          }
          const text = await page.evaluate(() => document.body.innerText.slice(0, 600)).catch(() => "");
          throw new Error(`${who} never got the other person's audio.\nPAGE TEXT: ${text}\nLAST LOGS:\n${logs[who].slice(-25).join("\n")}\nSERVER LOG TAIL:\n${stack.logs().slice(-1500)}`);
        }
      };
      await Promise.all([waitConnected(patientPage, "patient"), waitConnected(doctorPage, "doctor")]);
      for (const page of [patientPage, doctorPage]) {
        const a = await page.evaluate(remoteAudio);
        assert.equal(a.live, true);
        assert.equal(a.muted, false, "the other person's voice is NOT muted by default (no translation picked)");
      }
      if (process.env.E2E_SHOT_DIR) {
        fs.mkdirSync(process.env.E2E_SHOT_DIR, { recursive: true });
        await doctorPage.screenshot({ path: path.join(process.env.E2E_SHOT_DIR, `call-${label.replace(/\W+/g, "-")}-doctor.png`) });
      }
    });

    test("no page errors on either side", async () => {
      // "License expired" is thrown by a third-party library on this page in BOTH modes (it is there with the flag off too), not by the call.
      const bad = (l) => l.filter((x) => /^PAGEERROR/.test(x) && !/License expired/.test(x));
      assert.deepEqual(bad(logs.doctor), []);
      assert.deepEqual(bad(logs.patient), []);
    });

    test(flagOn ? "flag ON: the transcript controls are on the call screen, the call stays connected" : "flag OFF: no transcript controls and no transcript requests at all", async () => {
      const hasLanguage = async (page) => (await page.getByRole("button", { name: /language/i }).count()) > 0;
      if (flagOn) {
        // the server's default mode is consent: both are asked, and the transcript controls come only after both say Yes
        for (const page of [doctorPage, patientPage]) await page.getByText("Turn on translation and transcript?").waitFor({ timeout: 20000 });
        assert.equal(await hasLanguage(doctorPage), false, "no controls before the yes");
        assert.equal(await hasLanguage(patientPage), false);
        for (const page of [doctorPage, patientPage]) {
          await page.getByRole("group", { name: "Your language" }).getByRole("button", { name: "English" }).click();
          await page.getByRole("button", { name: "Yes", exact: true }).click();
        }
        await doctorPage.getByRole("button", { name: /language/i }).first().waitFor({ timeout: 20000 });
        assert.equal(await hasLanguage(patientPage), true);
      } else {
        assert.equal(await hasLanguage(doctorPage), false);
        assert.equal(await hasLanguage(patientPage), false);
        assert.doesNotMatch(logs.doctor.concat(logs.patient).join("\n"), /transcri/i);
      }
      const a = await doctorPage.evaluate(remoteAudio);
      assert.equal(a.live, true);
    });
  });
}

suite("transcription flags OFF (as before)", false);
suite("transcription flags ON", true);
// Separate stacks: the doctor who waited alone must not still hold the room when the real call test starts.
suite("transcription flags OFF", false, true);
suite("transcription flags ON", true, true);
