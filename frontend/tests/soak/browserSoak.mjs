// The two-browser soak: a doctor and a patient in two real Chromium browsers (each with its own fake microphone WAV), the REAL hook, engine
// and screens, a socket.io call server and a small API (soakServer.mjs), for 10 or 60 minutes, with the same trouble as the simulated soak:
// a socket drop every ~5 min, 20 s offline, a token that runs out, a stuck voice item, a 30 s background tab.
//   mock (default): the fake Azure SDK; the runner makes the speaker's recognizer "hear" each script sentence. Needs no Azure, no key.
//   --azure:        the real Azure SDK and service; the microphones play invented sentences read by Azure voices (makeSoakWav.mjs --azure).
//                   Needs AZURE_SPEECH_KEY / AZURE_SPEECH_REGION in THIS terminal (never written or printed). Costs Azure minutes.
// Invented sentences only. No real people, no real patient audio, no database, nothing sent anywhere but Azure in --azure mode.
//
//   from frontend/:  npm run test:soak:quick     (10 min)      npm run test:soak:60    (60 min)
//   options: --minutes N  --azure  --headed  --flags-off  --out <folder outside the repository>
// Exit code 0 = every pass mark met on both sides. Results: <out>/soak-report.json and <out>/soak-report.md.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { scriptLine, LINE_EVERY_MS, schedule, judgeSide } from "./soakCore.mjs";
import { startSoakServer } from "./soakServer.mjs";
import { makeSoakWavs } from "./makeSoakWav.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(here, "..", "..");
const require = createRequire(import.meta.url);
const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const has = (name) => process.argv.includes(name);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MINUTES = Number(arg("--minutes", "10"));
const AZURE = has("--azure");
const OUT = arg("--out", path.join(os.tmpdir(), `hc-soak-${new Date().toISOString().replace(/[:.]/g, "-")}`));
const APPT = (Date.now().toString(16) + "0".repeat(24)).slice(0, 24); // a made-up appointment id for this run
const say = (...a) => console.log(`[soak ${new Date().toISOString().slice(11, 19)}]`, ...a);

async function main() {
  const { chromium } = require("playwright-core");
  const { createServer } = await import("vite");
  const reactPlugin = (await import("@vitejs/plugin-react")).default;
  const { findBrowser } = await import("../e2e/adminAppointments/helpers.mjs");
  const exe = findBrowser();
  if (!exe) throw new Error("no Chromium found (npx playwright install chromium, or set CHROME_PATH)");
  if (AZURE && !process.env.AZURE_SPEECH_KEY) throw new Error("--azure needs AZURE_SPEECH_KEY in this terminal's environment");
  fs.mkdirSync(OUT, { recursive: true });
  say(`${MINUTES} min, ${AZURE ? "REAL Azure" : "mock Azure"}, results in ${OUT}`);

  const server = await startSoakServer({ azure: AZURE, appointmentId: APPT, log: say });
  const wavs = await makeSoakWavs(path.join(OUT, "mic"), { azure: AZURE });
  const vite = await createServer({
    configFile: false, root: frontendRoot, logLevel: "silent",
    plugins: [{ name: "soak-api", configureServer(s) { s.middlewares.use(server.api); } }, reactPlugin()],
    resolve: { alias: AZURE ? {} : { "microsoft-cognitiveservices-speech-sdk": path.join(frontendRoot, "tests", "e2e", "transcription", "harness", "fakeSpeechSdk.mjs") } },
    define: { "import.meta.env.VITE_API_URL": JSON.stringify("") },
    server: { port: 0, host: "127.0.0.1", fs: { allow: [path.resolve(frontendRoot, "..")] } },
    optimizeDeps: { entries: ["tests/soak/harness/index.html"] },
  });
  await vite.listen();
  const base = vite.resolvedUrls.local[0].replace(/\/$/, "");

  const sides = {};
  for (const role of ["doctor", "patient"]) {
    const browser = await chromium.launch({
      executablePath: exe, headless: !has("--headed"),
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${wavs[role]}`, "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
    });
    const context = await browser.newContext({ permissions: ["microphone"], viewport: { width: 900, height: 700 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    await page.goto(`${base}/tests/soak/harness/index.html?role=${role}&appt=${APPT}&io=${encodeURIComponent(server.socketUrl)}${has("--flags-off") ? "&flags=off" : ""}`);
    const cdp = await context.newCDPSession(page);
    sides[role] = { role, browser, context, page, cdp, errors, troubled: [] };
  }
  for (const s of Object.values(sides)) await s.page.waitForFunction(() => window.__soak && window.__soak.started, null, { timeout: 30000 });
  await sleep(2000);
  say("both sides started");

  const heapMb = async (s) => { try { await s.cdp.send("HeapProfiler.collectGarbage"); const h = await s.cdp.send("Runtime.getHeapUsage"); return Math.round((h.usedSize / 1048576) * 10) / 10; } catch { return null; } };
  const other = (r) => (r === "doctor" ? "patient" : "doctor");
  const t0 = Date.now();
  const markDown = (role, from, to) => sides[role].troubled.push({ from, to });

  // trouble, on a timer
  const counts = { drop: 0, offline: 0, token: 0, stuckTts: 0, background: 0 };
  const timers = schedule(MINUTES).map((ev) => setTimeout(async () => {
    const s = sides[ev.role];
    counts[ev.kind] += 1;
    say(`trouble: ${ev.kind} (${ev.role})`);
    try {
      if (ev.kind === "drop") { markDown(ev.role, Date.now(), Date.now() + ev.ms + 5000); await s.page.evaluate((ms) => window.__soak.socketDown(ms), ev.ms); }
      else if (ev.kind === "offline") {
        markDown(ev.role, Date.now(), Date.now() + ev.ms + 8000);
        await s.context.setOffline(true);
        await s.page.evaluate((ms) => window.__soak.socketDown(ms), ev.ms);
        setTimeout(() => s.context.setOffline(false).catch(() => {}), ev.ms - 300);
      } else if (ev.kind === "token") {
        if (AZURE) server.shortTokenNext(ev.role);
        else await s.page.evaluate(() => { const r = window.__sdk.log.recognizers.filter((x) => x.started && !x.closed).at(-1); if (r) r.fail("WebSocket upgrade failed: Authentication error (401).", 1); });
      } else if (ev.kind === "stuckTts") await s.page.evaluate(() => window.__soak.stickNextVoice());
      else if (ev.kind === "background") {
        markDown(ev.role, Date.now(), Date.now() + ev.ms + 5000);
        await s.page.evaluate(() => window.__soak.setHidden(true));
        setTimeout(() => s.page.evaluate(() => window.__soak.setHidden(false)).catch(() => {}), ev.ms);
      }
    } catch (e) { say(`trouble ${ev.kind} failed: ${String(e.message).slice(0, 120)}`); }
  }, ev.at));

  // the script (mock): the speaker's fake recognizer "hears" one sentence every 6 s. (--azure: the microphones speak; nothing to do.)
  const total = Math.floor((MINUTES * 60000) / LINE_EVERY_MS);
  let heapStart = null;
  for (let n = 0; n < total; n++) {
    const due = t0 + n * LINE_EVERY_MS + 2600;
    await sleep(Math.max(0, due - Date.now()));
    if (!AZURE) {
      const line = scriptLine(n);
      await sides[line.speaker].page.evaluate((l) => {
        if (window.__soak.hidden) return; // a background tab is paused: nothing is recognized
        const r = window.__sdk.log.recognizers.filter((x) => x.started && !x.closed).at(-1);
        if (r) r.finish(l.text, l.tr, { lang: l.lang, conf: l.conf, durationMs: l.durationMs });
      }, line).catch((e) => say(`line ${n}: ${String(e.message).slice(0, 80)}`));
    }
    if (n === Math.floor(total / 6)) heapStart = { doctor: await heapMb(sides.doctor), patient: await heapMb(sides.patient) };
    if (n % 50 === 0) say(`${Math.round((Date.now() - t0) / 60000)} min, line ${n}/${total}`);
  }
  timers.forEach(clearTimeout);
  say("script done; waiting 75 s for resends, backfill, uploads, the voice queue and a last health line");
  await sleep(75000);

  // collect and judge
  const results = [];
  const pages = {};
  for (const role of ["doctor", "patient"]) pages[role] = await sides[role].page.evaluate(() => ({ sentFinals: window.__soak.sentFinals, gotFinals: window.__soak.gotFinals, peerSeen: window.__soak.peerSeen, health: window.__soak.health, errors: window.__soak.errors, stuckVoice: window.__soak.stuckVoice || 0 }));
  for (const role of ["doctor", "patient"]) {
    const me = pages[role], them = pages[other(role)];
    const savedRows = server.store.filter((l) => l.role === other(role) && !(l.flags && l.flags.suspectedEcho));
    // mock: by the sentence (unique); --azure: by the caption id (the recognized text varies)
    const saved = AZURE ? savedRows.map((l) => l.clientId.replace(/^cap-/, "")) : savedRows.map((l) => l.original);
    const delivered = AZURE ? Object.keys(me.peerSeen) : [...new Set(Object.values(me.peerSeen).map((v) => v.text))];
    const clean = [];
    for (const [id, gotAt] of Object.entries(me.gotFinals)) {
      const sent = them.sentFinals[id];
      if (!sent) continue;
      const bad = [...sides[role].troubled, ...sides[other(role)].troubled].some((w) => sent.at >= w.from - 2000 && sent.at <= w.to);
      if (!bad) clean.push(gotAt - sent.at);
    }
    const h = me.health || {};
    const liveShown = Object.values(me.peerSeen).filter((v) => !v.backfilled && !v.check).length;
    const heapEnd = await heapMb(sides[role]);
    const memory = heapStart && heapStart[role] !== null && heapEnd !== null ? { startMb: heapStart[role], endMb: heapEnd, growthMb: Math.round((heapEnd - heapStart[role]) * 10) / 10 } : null;
    const r = judgeSide({ role, saved, delivered, cleanLatencies: clean, voice: { expected: liveShown, played: Number(h.vDone || 0), skippedOnPurpose: Number(h.vTimeout || 0) + Number(h.vDrop || 0) }, memory });
    r.health = { vQ: h.vQ, vDone: h.vDone, vFail: h.vFail, vTimeout: h.vTimeout, vDrop: h.vDrop, capResent: h.capResent, capAcked: h.capAcked, capGaveUp: h.capGaveUp, capDup: h.capDup, capBack: h.capBack, wdRestart: h.wdRestart, wdResync: h.wdResync };
    r.pageErrors = [...sides[role].errors, ...(me.errors || [])].slice(0, 10);
    r.stuckVoiceHit = me.stuckVoice;
    results.push(r);
  }
  const report = { minutes: MINUTES, azure: AZURE, flagsOff: has("--flags-off"), lines: total, events: counts, server: server.stats, savedLines: server.store.length, results, ok: results.every((r) => r.ok && r.pageErrors.length === 0) };
  fs.writeFileSync(path.join(OUT, "soak-report.json"), JSON.stringify(report, null, 2));
  const md = [
    `# Translation soak: ${MINUTES} min, ${AZURE ? "real Azure" : "mock Azure"}${report.flagsOff ? ", switches OFF" : ""}: ${report.ok ? "PASS" : "FAIL"}`,
    "", `Trouble: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}. Lines in the script: ${total}. Saved on the server: ${server.store.length}.`, "",
    "| side (listening) | saved by the other side | delivered here | missing | extra | max delay while up (ms) | delays over 10 s | voice expected / played / skipped on purpose | heap growth MB | result |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...results.map((r) => `| ${r.role} | ${r.saved} | ${r.delivered} | ${r.missing} | ${r.extra} | ${r.maxCleanLatencyMs} | ${r.stallsOver10s} | ${r.voiceExpected} / ${r.voicePlayed} / ${r.voiceSkippedOnPurpose} | ${r.memory ? r.memory.growthMb : "n/a"} | ${r.ok && r.pageErrors.length === 0 ? "pass" : "FAIL"} |`),
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "soak-report.md"), md + "\n");
  console.log("\n" + md + `\n\nWritten to ${OUT} (soak-report.json, soak-report.md)`);

  for (const s of Object.values(sides)) await s.browser.close().catch(() => {});
  await vite.close();
  await server.close();
  return report.ok;
}

main().then((ok) => process.exit(ok ? 0 : 1), (e) => { console.error(`soak could not run: ${String(e.message).slice(0, 300)}`); process.exit(2); });
