// The live transcript in real Chromium: two browser tabs (doctor and patient) with Chrome's fake microphone, the real hook, engine and
// screens, a fake Azure SDK, and a fake call socket between the tabs. What it proves:
//   • flag off = nothing: no request, no audio, no screen element
//   • notice shown and recorded on both sides
//   • the doctor picks German, the patient's recognizer starts translating into German, the doctor reads the German subtitle and sees it in the
//     transcript panel; the saved lines carry the English record
//   • muting stops the audio going to Azure and records a gap
//   • a page reload of one side: the other side tells it its language again
//   • Azure unreachable: the call goes on, the badge stays, the notice is still recorded, no crash
// Run from frontend/ (PowerShell or cmd):  npm run test:e2e:transcription
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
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
let skipReason = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  reactPlugin = (await import("@vitejs/plugin-react")).default;
  if (!findBrowser()) skipReason = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) {
  skipReason = `missing dependency: ${String(error.message).split("\n")[0]}`;
}

const APPT = "64b7f0c2a1b2c3d4e5f60718";

describe("live transcript in two real browser tabs", { skip: skipReason || false }, () => {
  let vite;
  let browser;
  let base;
  let seq = 0;
  const pageErrors = [];
  const closeUploads = []; // transcript uploads that reached the dev server (the ones sent while the tab was closing)

  const url = (role, extra = "") => `${base}/tests/e2e/transcription/harness/index.html?role=${role}&appt=${APPT}${extra}`;

  // A new browser context per test = a new "call": the tabs of one test share a BroadcastChannel, other tests cannot hear them.
  const newCall = async () => {
    const context = await browser.newContext({ permissions: ["microphone"], viewport: { width: 1280, height: 720 } });
    const open = async (role, extra = "") => {
      const page = await context.newPage();
      page.on("pageerror", (e) => pageErrors.push(`${role}: ${e}`));
      await page.goto(url(role, `${extra}&n=${++seq}`));
      return page;
    };
    return { context, open };
  };

  const liveRecognizer = (page) =>
    page.waitForFunction(() => (window.__sdk?.log.recognizers || []).some((r) => r.started && !r.closed)).then(() =>
      page.evaluateHandle(() => window.__sdk.log.recognizers.filter((r) => r.started && !r.closed).at(-1)));
  const hc = (page, fn) => page.evaluate(fn);
  const bodyText = (page) => page.locator("body").innerText();
  const posts = (page, needle) => hc(page, `window.__hc.requests.filter((r) => r.method === "POST" && r.url.includes(${JSON.stringify(needle)}))`);

  before(async () => {
    const recorder = {
      name: "record-transcript-uploads",
      configureServer(server) {
        server.middlewares.use("/api/appointments", (req, res) => {
          let body = "";
          req.on("data", (d) => { body += d; });
          req.on("end", () => { try { closeUploads.push({ url: req.url, auth: req.headers.authorization, role: req.headers["x-auth-role"], body: JSON.parse(body) }); } catch { /* not json */ } res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ accepted: 1, duplicates: 0, rejected: [] })); });
        });
      },
    };
    vite = await createServer({
      configFile: false,
      root: frontendRoot,
      logLevel: "silent",
      plugins: [recorder, reactPlugin()],
      resolve: { alias: { "microsoft-cognitiveservices-speech-sdk": path.join(here, "harness", "fakeSpeechSdk.mjs") } },
      define: { "import.meta.env.VITE_API_URL": JSON.stringify("") },
      server: { port: 0, host: "127.0.0.1", fs: { allow: [path.resolve(frontendRoot, "..")] } },
      optimizeDeps: { entries: ["tests/e2e/transcription/harness/index.html"] },
    });
    await vite.listen();
    base = vite.resolvedUrls.local[0].replace(/\/$/, "");
    browser = await chromium.launch({
      executablePath: findBrowser(),
      headless: true,
      args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
    });
  });

  after(async () => {
    await browser?.close();
    await vite?.close();
  });

  test("flag off: no request, no audio, no element, no message to the other side", async () => {
    const { context, open } = await newCall();
    const page = await open("doctor", "&flag=off");
    await page.waitForFunction(() => window.__hc.gum >= 1);
    await page.waitForTimeout(800);
    const seen = await hc(page, "({ requests: window.__hc.requests.length, audio: window.__hc.audioContexts, bus: window.__hc.busMessages, sdk: Boolean(window.__sdk) })");
    assert.deepEqual(seen, { requests: 0, audio: 0, bus: 0, sdk: false });
    assert.doesNotMatch(await bodyText(page), /Transcribing|Language|Transcript/);
    assert.equal(await page.locator(".hc-tr__badge").count(), 0);
    await context.close();
  });

  test("iPhone: every answer to 'Which language will you speak?' unlocks the audio inside the tap", async () => {
    const { context, open } = await newCall();
    const patient = await open("patient");
    const prompt = patient.getByRole("group", { name: "Which language will you speak?" });
    await prompt.waitFor();
    const resumes = () => hc(patient, "window.__hc.resumesInTap");
    assert.equal(await resumes(), 0, "nothing has been tapped yet");
    await prompt.getByRole("button", { name: "Other…" }).click();
    assert.ok((await resumes()) >= 1, "the 'Other…' tap unlocks the audio (the list that follows is a select, which may not count as a tap)");
    const afterOther = await resumes();
    await prompt.getByRole("combobox", { name: "Other language" }).selectOption({ index: 1 });
    assert.ok((await resumes()) > afterOther, "choosing a language unlocks the audio");
    await context.close();

    const second = await newCall();
    const page = await second.open("patient");
    const prompt2 = page.getByRole("group", { name: "Which language will you speak?" });
    await prompt2.waitFor();
    await prompt2.getByRole("button", { name: "English" }).click();
    assert.ok((await hc(page, "window.__hc.resumesInTap")) >= 1, "the English tap unlocks the audio");
    await second.context.close();
  });

  test("closing the tab sends the lines still waiting (they reach the server even though the page is gone)", async () => {
    const { context, open } = await newCall();
    const patient = await open("patient", "&lang=hi-IN");
    const rec = await liveRecognizer(patient);
    await rec.evaluate((r) => r.finish("मुझे सिरदर्द है", { en: "I have a headache" }, { lang: "hi-IN", conf: 0.92, durationMs: 1800 }));
    closeUploads.length = 0;
    await patient.goto("about:blank"); // the tab goes away right now, before the 2 s upload timer
    const deadline = Date.now() + 8000;
    while (!closeUploads.some((u) => u.body.items.some((i) => i.type === "line")) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 100));
    const sent = closeUploads.find((u) => u.body.items.some((i) => i.type === "line"));
    assert.ok(sent, "the last line reached the server");
    assert.match(sent.url, /\/transcript$/);
    assert.equal(sent.auth, "Bearer test-token");
    assert.equal(sent.role, "patient");
    await context.close();
  });

  test("opt-in: nothing starts, records or reaches Azure until both say Yes; either person can turn it off for both; turning it on again asks again", async () => {
    const { context, open } = await newCall();
    const doctor = await open("doctor", "&mode=consent");
    const patient = await open("patient", "&mode=consent");
    const question = (page) => page.getByText("Turn on translation and transcript?");
    const consentPosts = (page) => hc(page, "window.__hc.requests.filter((r) => r.method === 'POST' && r.url.includes('transcript-notice') && r.body.consent).map((r) => r.body.consent + ':' + r.body.version)");
    const recognizers = (page) => hc(page, "(window.__sdk?.log.recognizers || []).filter((r) => r.started && !r.closed).length");

    // the question on both screens; nothing else: no badge, no recognizer, no token, no notice record, no audio
    await question(doctor).waitFor();
    await question(patient).waitFor();
    await patient.waitForTimeout(800);
    for (const page of [doctor, patient]) {
      assert.equal(await page.locator(".hc-tr__badge").count(), 0, "no Transcribing badge before the yes");
      assert.equal(await recognizers(page), 0);
      assert.equal(await hc(page, "window.__hc.requests.filter((r) => r.url.includes('speech-token')).length"), 0, "no token");
      assert.equal(await hc(page, "window.__hc.requests.length"), 0, "nothing sent to the server at all");
      assert.equal(await hc(page, "Boolean(window.__sdk)"), false, "the speech SDK is not even loaded");
    }

    // "Your language" is required: nothing is preselected (no profile language here), so Yes waits for a tap on a language
    assert.equal(await patient.getByRole("button", { name: "Yes", exact: true }).isDisabled(), true, "Yes is disabled until a language is chosen");
    await patient.getByRole("group", { name: "Your language" }).getByRole("button", { name: "Hindi" }).click();
    assert.equal(await patient.getByRole("button", { name: "Yes", exact: true }).isDisabled(), false);

    // one Yes is not enough, and nobody can say it for the other
    await patient.getByRole("button", { name: "Yes", exact: true }).click();
    await patient.getByText("Waiting for the other person to agree").waitFor();
    await patient.waitForTimeout(800);
    assert.equal(await question(doctor).count(), 1, "the doctor is still asked");
    assert.equal(await recognizers(patient) + (await recognizers(doctor)), 0);
    assert.deepEqual(await consentPosts(patient), ["accepted:consent-v0-placeholder"], "the yes is saved with the wording version");

    // the doctor's Yes: both start
    await doctor.getByRole("group", { name: "Your language" }).getByRole("button", { name: "English" }).click();
    await doctor.getByRole("button", { name: "Yes", exact: true }).click();
    for (const page of [doctor, patient]) {
      await page.getByText("Transcribing", { exact: true }).waitFor();
      await page.waitForFunction(() => (window.__sdk?.log.recognizers || []).some((r) => r.started && !r.closed));
    }
    assert.deepEqual(await consentPosts(doctor), ["accepted:consent-v0-placeholder"]);

    // the patient turns it off: it stops for the doctor too, at once
    await patient.getByRole("button", { name: "Turn off" }).click();
    await doctor.getByText("Translation and transcript are off.").waitFor();
    await patient.getByText("Translation and transcript are off.").waitFor();
    for (const page of [doctor, patient]) {
      await page.waitForFunction(() => (window.__sdk?.log.recognizers || []).every((r) => r.closed || !r.started));
      assert.equal(await page.locator(".hc-tr__badge").count(), 0);
    }
    await patient.waitForFunction(() => window.__hc.requests.some((r) => r.url.includes("transcript-notice") && r.body.consent === "declined"));

    // the doctor asks again: the patient is asked, nothing switches on by itself
    await doctor.getByRole("button", { name: "Turn on" }).click();
    await question(patient).waitFor();
    await patient.waitForTimeout(600);
    assert.equal(await recognizers(patient) + (await recognizers(doctor)), 0, "not on until the patient says yes");
    await patient.getByRole("group", { name: "Your language" }).getByRole("button", { name: "Hindi" }).click();
    await patient.getByRole("button", { name: "Yes", exact: true }).click();
    for (const page of [doctor, patient]) await page.getByText("Transcribing", { exact: true }).waitFor();
    await context.close();
  });

  test("both sides see the notice and the server gets one notice record from each", async () => {
    const { context, open } = await newCall();
    const doctor = await open("doctor");
    const patient = await open("patient");
    for (const page of [doctor, patient]) {
      await page.getByText("This call is being transcribed.").waitFor();
      await page.getByText("Transcribing", { exact: true }).waitFor();
      await page.waitForFunction(() => window.__hc.requests.some((r) => r.url.includes("transcript-notice")));
    }
    assert.equal((await posts(doctor, "transcript-notice")).length, 1);
    assert.equal((await posts(patient, "transcript-notice")).length, 1);
    // the notice can be closed; the badge stays
    await doctor.getByRole("button", { name: "Close this notice" }).click();
    assert.equal(await doctor.getByText("This call is being transcribed.").count(), 0);
    assert.equal(await doctor.getByText("Transcribing", { exact: true }).count(), 1);
    await context.close();
  });

  test("doctor reads German: the patient's recognizer translates into German, the doctor sees the German subtitle, the English record is saved", async () => {
    const { context, open } = await newCall();
    const doctor = await open("doctor", "&lang=de-DE");
    const patient = await open("patient", "&lang=hi-IN");
    await liveRecognizer(patient);

    // default = Real voice (no translation)
    await doctor.getByRole("button", { name: /Language/ }).click();
    const realVoice = doctor.getByRole("radio", { name: /Real voice \(no translation\)/ });
    assert.equal(await realVoice.getAttribute("aria-checked"), "true");
    await doctor.getByRole("radio", { name: /^German/ }).click();
    await doctor.waitForFunction(() => window.__hc.state().readLang === "de");

    // the patient's side learns it and adds German to the RUNNING recognizer
    await patient.waitForFunction(() => window.__hc.state().peerReadLang === "de");
    await patient.waitForFunction(() => window.__sdk.log.recognizers.some((r) => r.targetLanguages.includes("de")));

    // the patient speaks Hindi; Azure (fake) returns the Hindi text with English and German translations
    const rec = await liveRecognizer(patient);
    await rec.evaluate((r) => r.finish("मुझे सिरदर्द है", { en: "I have a headache", de: "Ich habe Kopfschmerzen" }, { lang: "hi-IN", conf: 0.92, durationMs: 1800 }));

    await doctor.getByText("Ich habe Kopfschmerzen").first().waitFor();
    assert.match(await bodyText(doctor), /Machine-translated, may contain errors/);

    // the doctor's transcript panel lists it with who said it
    await doctor.getByRole("button", { name: /Transcript/ }).click();
    const panel = doctor.getByRole("dialog", { name: "Live transcript" });
    await panel.getByText("मुझे सिरदर्द है").waitFor();
    await panel.getByText("Ich habe Kopfschmerzen").waitFor();
    assert.match(await panel.innerText(), /Patient/);

    // what the patient's browser saved: the original and the ENGLISH record (not German)
    await patient.waitForFunction(() => window.__hc.requests.some((r) => r.url.endsWith("/transcript") && r.method === "POST"), null, { timeout: 15000 });
    const lines = (await posts(patient, "/transcript")).filter((r) => !r.url.includes("notice")).flatMap((r) => r.body.items);
    const line = lines.find((l) => l.type === "line");
    assert.ok(line, "a line was uploaded");
    assert.equal(line.original, "मुझे सिरदर्द है");
    assert.equal(line.translations.en, "I have a headache");
    assert.equal(line.translations.de, "Ich habe Kopfschmerzen"); // the reader's language is kept next to the English record
    await context.close();
  });

  test("muting stops the audio going to Azure and records a gap; unmuting resumes", async () => {
    const { context, open } = await newCall();
    const patient = await open("patient");
    await open("doctor");
    await liveRecognizer(patient);
    const sent = () => patient.evaluate("window.__sdk.log.pushes.reduce((n, p) => n + p.written.length, 0)");
    await patient.waitForTimeout(600);
    const flowing1 = await sent();
    await patient.waitForTimeout(600);
    assert.ok((await sent()) > flowing1, "audio flows to the recognizer while not muted");

    await patient.locator("#mute").click();
    await patient.waitForFunction(() => window.__hc.state().muted === true);
    await patient.waitForTimeout(400);
    const frozen = await sent();
    await patient.waitForTimeout(800);
    assert.equal(await sent(), frozen, "no audio is sent while muted");

    await patient.locator("#mute").click();
    await patient.waitForFunction(() => window.__hc.state().muted === false);
    await patient.waitForTimeout(800);
    assert.ok((await sent()) > frozen, "audio resumes after unmuting");

    await patient.waitForFunction(() => window.__hc.requests.some((r) => r.url.endsWith("/transcript") && r.body.items.some((i) => i.type === "gap")), null, { timeout: 20000 });
    const items = (await posts(patient, "/transcript")).filter((r) => !r.url.includes("notice")).flatMap((r) => r.body.items);
    assert.equal(items.find((i) => i.type === "gap").reason, "muted");
    await context.close();
  });

  test("a reloaded tab is told the other side's language again", async () => {
    const { context, open } = await newCall();
    const doctor = await open("doctor");
    const patient = await open("patient");
    await patient.getByRole("button", { name: /Language/ }).click();
    await patient.getByRole("radio", { name: /^Hindi/ }).click();
    await doctor.waitForFunction(() => window.__hc.state().peerReadLang === "hi");
    await doctor.reload();
    await doctor.waitForFunction(() => window.__hc.state().phase === "running");
    await doctor.waitForFunction(() => window.__hc.state().peerReadLang === "hi", null, { timeout: 15000 });
    await context.close();
  });

  test("Azure unreachable: the call goes on, the badge and the notice stay, the notice is still recorded, no page error", async () => {
    const before = pageErrors.length;
    const { context, open } = await newCall();
    const doctor = await open("doctor", "&sdk=down");
    await doctor.waitForFunction(() => window.__hc.state().phase === "unavailable");
    assert.match(await bodyText(doctor), /Transcribing/);
    await doctor.waitForFunction(() => window.__hc.requests.some((r) => r.url.includes("transcript-notice")));
    assert.equal(pageErrors.length, before, pageErrors.slice(before).join("\n"));
    await context.close();
  });

  test("a crashing overlay is contained: the rest of the call screen keeps working and the Transcribing badge stays", async () => {
    const before = pageErrors.length;
    const { context, open } = await newCall();
    const doctor = await open("doctor");
    await doctor.getByText("This call is being transcribed.").waitFor();
    await hc(doctor, "window.__hc.breakOverlay()");
    await doctor.getByText("This call is being transcribed.").waitFor({ state: "detached" }); // the overlay is gone
    assert.equal(await doctor.getByText("Transcribing", { exact: true }).count(), 1, "the badge is still shown");
    await doctor.locator("#mute").click(); // the call's own controls still work
    assert.equal(await doctor.locator("#mute").innerText(), "Unmute");
    await doctor.waitForFunction(() => window.__hc.state().muted === true);
    assert.equal(pageErrors.length, before, pageErrors.slice(before).join("\n"));
    await context.close();
  });

  test("a mic swap to a camera-only stream in the real browser never throws, and audio flows again after the next mic", async () => {
    const { context, open } = await newCall();
    const page = await open("doctor", "&flag=off");
    const result = await page.evaluate(async () => {
      const { createMicPipeline } = await import("/src/features/translation/micPipeline.js");
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      const canvas = document.createElement("canvas");
      canvas.getContext("2d");
      const cameraOnly = canvas.captureStream(5);
      const ctx = new AudioContext();
      await ctx.resume();
      let chunks = 0;
      const waitFor = async (n) => { const end = performance.now() + 15000; while (chunks < n && performance.now() < end) await new Promise((r) => setTimeout(r, 100)); };
      const pipe = createMicPipeline({ ctx, stream: mic, sink: () => { chunks += 1; } });
      pipe.start();
      await waitFor(2);
      let browserThrows = false;
      try { ctx.createMediaStreamSource(cameraOnly); } catch { browserThrows = true; }
      let threw = "";
      try { pipe.swapStream(cameraOnly); } catch (e) { threw = e.name; }
      const atSwap = chunks;
      pipe.swapStream(await navigator.mediaDevices.getUserMedia({ audio: true }));
      await waitFor(atSwap + 3);
      const out = { browserThrows, threw, before: atSwap, after: chunks - atSwap };
      pipe.stop(); await ctx.close();
      return out;
    });
    assert.equal(result.browserThrows, true, "the browser really does refuse a stream without audio");
    assert.equal(result.threw, "", JSON.stringify(result));
    assert.ok(result.before >= 2 && result.after >= 3, JSON.stringify(result));
    await context.close();
  });

  test("no page error in any test", () => {
    assert.deepEqual(pageErrors, []);
  });
});
