/* global window */
// End-to-end check of consultation recording in a real browser.
//
// Runs the real backend routes (database in memory, S3 replaced by an in-memory store), serves the real frontend
// recorder code through Vite, and opens a browser with a fake camera and microphone. Inside the page two people are
// connected by a real WebRTC call and the doctor's side records, uploads and finishes two parts. Then the saved files
// are checked with ffprobe/ffmpeg: video and audio present, long enough, decodable start to end, not silent.
//
// Not part of `npm test`. Run from backend/:  node tests/e2e/recordingBrowser.e2e.js [chromium|firefox]
// Needs: frontend packages installed, a Playwright browser (npx playwright-core install chromium firefox), ffmpeg.
const path = require("node:path");
const fs = require("node:fs");
const http = require("node:http");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { installFakeS3 } = require("../helpers/fakeRecordingS3");

const fake = installFakeS3();
process.env.CONSULTATION_RECORDING_ENABLED = "true";

const DirectVideoRoom = require("../../models/DirectVideoRoom");
const ConsultationRecording = require("../../models/ConsultationRecording");
const recordingRoutes = require("../../routes/consultationRecordings");
const { signSessionToken } = require("../../utils/directSessionToken");
const { runConsultationRecordingJob } = require("../../jobs/consultationRecordingJob");

const FRONTEND = path.resolve(__dirname, "..", "..", "..", "frontend");
const OUT = process.env.RECORDING_E2E_OUT || path.resolve(__dirname, "..", "..", "..", "recording-e2e-output");
const browserName = process.argv[2] || "chromium";
const FIRST_MS = Number(process.env.RECORDING_E2E_FIRST_MS || 35000);
const SECOND_MS = Number(process.env.RECORDING_E2E_SECOND_MS || 15000);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frontRequire = require("node:module").createRequire(path.join(FRONTEND, "package.json"));

function decodeReport(file) {
  const res = require("node:child_process").spawnSync(
    "ffmpeg",
    ["-hide_banner", "-nostats", "-v", "info", "-i", file, "-af", "volumedetect", "-f", "null", "-"],
    { encoding: "utf8" },
  );
  const text = `${res.stdout}\n${res.stderr}`;
  const times = [...text.matchAll(/time=(\d+):(\d+):(\d+\.\d+)/g)];
  const last = times[times.length - 1];
  const decodedSec = last ? Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]) : 0;
  const mean = text.match(/mean_volume:\s*(-?[\d.]+|-inf) dB/);
  const errors = text
    .split("\n")
    .filter((l) => /error|invalid|corrupt/i.test(l) && !/^\s*Input|non monotonically/i.test(l));
  return { exitCode: res.status, decodedSec, meanVolumeDb: mean ? Number(mean[1]) : null, errors };
}

const t0 = Date.now();
const step = (m) => console.log(`[e2e] +${((Date.now() - t0) / 1000).toFixed(1)}s ${m}`);

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  step("starting database");
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await ConsultationRecording.init();
  step("database up");

  const roomId = `${browserName === "firefox" ? "f" : "c"}0e2e0e2e0e2e0e2e0e2e`;
  const sessionId = "sess-doctor-e2e";
  await DirectVideoRoom.create({
    roomId,
    createdBy: new mongoose.Types.ObjectId(),
    status: "active",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    doctorSession: { sessionId, guestId: "g1", startedAt: new Date() },
    patientSession: { sessionId: "sess-patient-e2e", guestId: "g2", startedAt: new Date() },
  });
  const token = signSessionToken({ roomId, role: "doctor", sessionId });

  const { createServer } = await import(require("node:url").pathToFileURL(frontRequire.resolve("vite")).href);
  const vite = await createServer({
    root: FRONTEND,
    configFile: false,
    appType: "custom",
    logLevel: "warn",
    server: { middlewareMode: true, hmr: false },
  });

  step("vite up");
  const app = express();
  app.use(express.json());
  app.use("/api/consultation-recordings", recordingRoutes);
  app.get("/harness", (_req, res) =>
    res.type("html").send('<!doctype html><html><body><script type="module" src="/e2e/recording-harness.js"></script></body></html>'),
  );
  app.use(vite.middlewares);
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  console.log(`[e2e] ${browserName}: server on ${base}`);

  const pw = frontRequire("playwright-core");
  const browser =
    browserName === "firefox"
      ? await pw.firefox.launch({
          firefoxUserPrefs: {
            "media.navigator.streams.fake": true,
            "media.navigator.permission.disabled": true,
            "media.autoplay.default": 0,
            "media.autoplay.block-webaudio": false,
          },
        })
      : await pw.chromium.launch({
          args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
        });
  step(`${browserName} launched`);
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on("console", (m) => console.log(`[page] ${m.text()}`));
  page.on("pageerror", (e) => console.log(`[page error] ${e.message}`));

  // A network drop on the doctor's side: piece uploads fail from 5s to 22s into part 1, then come back.
  let dropUploads = false;
  let refusedUploads = 0;
  await page.route("**/chunks/**", (route) => {
    if (dropUploads) {
      refusedUploads += 1;
      return route.abort("internetdisconnected");
    }
    return route.continue();
  });
  // Timed from the moment part 1 starts recording (the page calls e2eMark).
  await page.exposeFunction("e2eMark", (what) => {
    console.log(`[e2e] mark ${what}`);
    if (what !== "part1-recording") return;
    setTimeout(() => {
      dropUploads = true;
      console.log("[e2e] network drop starts");
    }, 5000);
    setTimeout(() => {
      dropUploads = false;
      console.log("[e2e] network back");
    }, 22000);
  });

  await page.goto(`${base}/harness`);
  await page.waitForFunction(() => window.harnessReady === true, null, { timeout: 60000 });
  step("page ready");
  // On the real call page the doctor has already clicked (join, PIN), which lets the browser play sound.
  await page.mouse.click(5, 5);
  const result = await page.evaluate((args) => window.runRecordingScenario(args), {
    roomId,
    token,
    firstMs: FIRST_MS,
    secondMs: SECOND_MS,
  });
  console.log(`[e2e] page result ${JSON.stringify({ ...result, logs: undefined }, null, 2)}`);
  result.logs.forEach((l) => console.log(`[page log] ${l}`));
  console.log(`[e2e] uploads refused during the drop: ${refusedUploads}`);

  for (let i = 0; i < 60; i += 1) {
    await runConsultationRecordingJob();
    const busy = await ConsultationRecording.exists({ "segments.status": { $in: ["recording", "pending_assembly", "assembling"] } });
    if (!busy) break;
    await wait(500);
  }
  const doc = await ConsultationRecording.findOne({ kind: "direct", refId: roomId }).lean();
  const summary = { browser: browserName, page: { ...result, logs: undefined }, refusedUploads, parts: [] };

  for (const seg of doc.segments) {
    const part = { no: seg.no, status: seg.status, mimeType: seg.mimeType, pieces: seg.receivedSeqs.length, bytes: seg.finalBytes };
    const seqs = [...seg.receivedSeqs].sort((a, b) => a - b);
    part.piecesInOrder = seqs.every((s, i) => s === i);
    if (seg.status === "ready") {
      const file = path.join(OUT, `${browserName}-part-${seg.no}.${seg.ext}`);
      fs.writeFileSync(file, fake.state.objects.get(seg.finalKey));
      const info = JSON.parse(
        execFileSync("ffprobe", ["-v", "error", "-show_streams", "-of", "json", file], { encoding: "utf8" }),
      );
      part.streams = info.streams.map((s) => ({ type: s.codec_type, codec: s.codec_name, width: s.width, height: s.height }));
      Object.assign(part, decodeReport(file));
      part.file = path.basename(file);
      // A still from the middle, to look at the layout by eye.
      try {
        execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(Math.max(1, part.decodedSec / 2)), "-i", file, "-frames:v", "1", file.replace(/\.\w+$/, ".jpg")]);
      } catch {
        /* the still is only a convenience */
      }
    }
    summary.parts.push(part);
  }
  summary.leftoverPieces = [...fake.state.objects.keys()].filter((k) => k.includes("/seg-")).length;
  fs.writeFileSync(path.join(OUT, `${browserName}-summary.json`), JSON.stringify(summary, null, 2));
  console.log(`[e2e] summary ${JSON.stringify(summary, null, 2)}`);

  // What must hold.
  const [p1, p2] = summary.parts;
  assert.equal(result.supported, true, "browser can record");
  assert.deepEqual(result.part1.filter((s) => !s.startsWith("stopping")), ["starting", "recording", "stopped"]);
  assert.deepEqual(result.part2.filter((s) => !s.startsWith("stopping")), ["starting", "recording", "stopped"]);
  assert.equal(result.callStateAfter, "connected", "the call stayed connected");
  assert.equal(result.callTracksLive, true, "recording never stopped the call's own camera or mic");
  assert.ok(result.framesDuringPart1 > (FIRST_MS / 1000) * 10, "the doctor kept receiving the patient's video while recording");
  assert.equal(result.hiddenVideosLeft, 0, "recorder cleaned up its hidden elements");
  assert.ok(refusedUploads > 0, "the network drop really blocked uploads");
  assert.equal(summary.parts.length, 2, "two parts");
  for (const [part, ms] of [[p1, FIRST_MS], [p2, SECOND_MS]]) {
    assert.equal(part.status, "ready", `part ${part.no} became a file`);
    assert.equal(part.piecesInOrder, true, `part ${part.no} has every piece`);
    assert.ok(part.streams.some((s) => s.type === "video" && s.width === 960 && s.height === 540), `part ${part.no} has 960x540 video`);
    assert.ok(part.streams.some((s) => s.type === "audio"), `part ${part.no} has audio`);
    assert.equal(part.exitCode, 0, `part ${part.no} decodes`);
    assert.ok(part.decodedSec >= ms / 1000 - 3, `part ${part.no} is about ${ms / 1000}s long (got ${part.decodedSec}s)`);
    // Part 2 is recorded with the doctor's mic muted, so its sound proves the patient's voice is in the file.
    const whose = part.no === 2 ? "the patient's voice" : "sound";
    assert.ok(part.meanVolumeDb !== null && part.meanVolumeDb > -60, `part ${part.no} has ${whose} (${part.meanVolumeDb} dB)`);
  }
  assert.ok(p1.pieces >= Math.floor(FIRST_MS / 10000), "part 1 arrived in about 10 second pieces");
  assert.equal(summary.leftoverPieces, 0, "pieces were removed after joining");
  console.log(`[e2e] ${browserName}: ALL CHECKS PASSED`);

  await browser.close();
  await vite.close();
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
  await mongod.stop();
}

// A stuck step must fail with a message, not hang the job.
const watchdog = setTimeout(() => {
  console.error("[e2e] FAILED: took longer than 8 minutes");
  process.exit(1);
}, 8 * 60 * 1000);
watchdog.unref();

main().catch((err) => {
  console.error("[e2e] FAILED:", err);
  process.exit(1);
});
