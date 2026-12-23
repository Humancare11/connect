// One command for every call test:   npm run test:calls            (from e2e/)
//                                    npm run test:calls -- --quick  (without the long Playwright suite)
//                                    npm run test:calls -- --list   (only show what would run)
//                                    npm run test:calls -- --only=Playwright   (one group)
//                                    npm run test:smoke             (about 10-15 min: one test each for join, refresh, reconnect, camera deny, transcript)
// Everything uses in-memory or throwaway local databases. Needs: dependencies installed in backend/, frontend/ and e2e/, Chromium,
// and (for the Playwright suite) mongod on PATH or in MONGOD_BIN, with ports 5000, 5173 (or E2E_FRONTEND_PORT) and 27018 free. A long run: stay on power.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = new Set((process.argv.indexOf("--", 2) === -1 ? process.argv.slice(2) : process.argv.slice(2, process.argv.indexOf("--", 2))));
// anything after a lone "--" goes to Playwright, e.g.  npm run test:calls -- --only=Playwright -- --grep "m2"
const dash = process.argv.indexOf("--", 2);
const passThrough = dash === -1 ? [] : process.argv.slice(dash + 1);
const node = (...rest) => [process.execPath, "--test", "--test-force-exit", ...rest];
const names = (dir, list, suffix) => list.map((name) => `${dir}/${name}${suffix}`);

const GROUPS = [
  {
    name: "frontend call unit tests",
    cwd: "frontend",
    files: [
      ...names("src/utils", ["adaptiveVideo", "callRoute", "callStatsSample", "directPinRunner", "doctorIceRestart", "iceRecoveryBudget", "keepLiveCall", "localMediaRecovery", "negotiationRules", "precallCheck", "remoteVideoWatch", "retryBackoff", "roomDenyRetry", "rtcIceConfig", "signalingGate", "slowConnectNotice", "socketLiveness"], ".test.mjs"),
      ...names("tests", ["langIdMeasureLib", "pcmStream", "transcriptionAudio", "transcriptionCallScenarios", "transcriptionCallScreenWiring", "transcriptionCloseTransport", "transcriptionConsent", "transcriptionDoseSafety", "transcriptionEngine", "transcriptionFlag", "transcriptionHealth", "transcriptionReliable", "transcriptionTokenFresh", "transcriptionVoiceTimeout", "transcriptionLanguages", "transcriptionLaunchLanguages", "transcriptionListenerOnly", "transcriptionOneVoice", "transcriptionRecognizer", "transcriptionRetry", "transcriptionSafetyNet", "transcriptionStickyLanguage", "transcriptionTerms", "transcriptionTermsLanguage", "transcriptionTermsCall", "transcriptionSavedLines", "transcriptionSoakSim", "transcriptionSteadyRealVoice", "transcriptionDesktopBackground", "transcriptionTargetCheck", "transcriptionMeasure", "transcriptionPeerGone", "transcriptionExpectedLanguage", "transcriptionSecondOpinion", "transcriptionWrongLanguage", "transcriptionLineMatch", "transcriptionQuietSpeech", "transcriptionVoiceClarity", "transcriptionDoseHindi", "transcriptionDosePairs", "transcriptionSecondOpinionHinglish", "langIdCallCheck", "transcriptionSubtitlesListenerOnly", "transcriptionUi", "transcriptionViewer", "transcriptionWorklet", "trackerGuard"], ".test.mjs"),
      "src/features/call/core/callClock.test.mjs",
    ],
    command: (files) => node(...files),
  },
  {
    name: "backend call unit tests",
    cwd: "backend",
    files: names("tests", ["appointmentRoomAccess", "appointmentRoomState", "callReportRecorder", "callRouteReport", "callStats", "captionRelay", "directCallAlerts", "directPinAttemptLimiter", "directPinCrypto", "directSessionToken", "inputGuards", "precallChecks", "presenceDown", "roomDenyReason", "socketErrorGuard", "socketInputValidation", "transcriptionConfig", "transcriptionLanguages", "transcriptConsent", "transcriptConsentRelay", "adminPatientTranscripts", "backgroundJobs", "transcriptNotice", "transcriptRoutes", "speechToken", "translationHealth", "translationReliability"], ".test.js"),
    command: (files) => node("--test-concurrency=3", "--test-timeout=600000", ...files),
  },
  {
    name: "backend signaling integration tests",
    cwd: "backend",
    files: names("tests/integration", ["backgroundJobs", "callReport", "captions", "joinConfirm", "precall", "signaling"], ".itest.js"),
    command: (files) => node("--test-concurrency=1", "--test-timeout=300000", ...files),
  },
  {
    name: "two-browser call tests",
    cwd: "frontend",
    files: [...names("tests/e2e/videoCall", ["videoCall", "contextRefresh", "heldCall", "iceRestartGlare", "callTimer", "captionsRender"], ".e2e.test.mjs"), "tests/e2e/transcription/transcription.e2e.test.mjs"],
    command: (files) => node("--test-concurrency=1", "--test-timeout=300000", ...files),
  },
  {
    name: "Playwright call suite (e2e/)",
    cwd: "e2e",
    long: true,
    files: ["playwright.config.js"],
    // never pass --reporter: it would replace the reporters that save the failure logs
    command: () => [process.execPath, path.join("node_modules", "@playwright", "test", "cli.js"), "test", ...passThrough],
  },
];

// The quick set for every commit (--smoke): one existing test each, chosen from the suites above.
const SMOKE = [
  {
    name: "smoke: Playwright (appointment join, direct join, refresh, socket reconnect, camera deny + Retry)",
    cwd: "e2e",
    files: ["playwright.config.js"],
    command: () => [
      process.execPath, path.join("node_modules", "@playwright", "test", "cli.js"), "test",
      "--grep", "(1 normal join — both sides see AND hear|j1: WhatsApp in-app browser UA|e1: doctor refreshes the page mid-call|2 patient offline 5s then back online|patient denies camera/mic: joins receive-only, doctor sees it joined)",
    ],
  },
  {
    name: "smoke: transcription in a real browser",
    cwd: "frontend",
    files: ["tests/e2e/videoCall/videoCall.e2e.test.mjs"],
    command: (files) => node("--test-timeout=300000", "--test-name-pattern=video call connects: transcription flags ON", ...files),
  },
];

// Per-run secrets and dummy settings for the throwaway stack (a checkout has no backend/.env, and the backend will not start
// without these); nothing is written to disk, and a value already set is left alone. No real service is configured.
const env = { ...process.env };
const b64 = () => crypto.randomBytes(32).toString("base64");
env.JWT_SECRET ||= crypto.randomBytes(48).toString("hex");
env.CHAT_ENCRYPTION_KEY ||= b64();
env.PHI_ENCRYPTION_KEY ||= b64();
env.EMAIL_ENCRYPTION_KEY ||= b64();
env.DIRECT_PIN_ENC_KEY ||= crypto.randomBytes(32).toString("hex");
env.DIRECT_SESSION_SECRET ||= crypto.randomBytes(24).toString("hex");
env.RTC_TURN_URLS ||= "turn:127.0.0.1:3478?transport=udp";
env.TURN_STATIC_AUTH_SECRET ||= crypto.randomBytes(12).toString("hex");
env.STRIPE_SECRET_KEY ||= "sk_test_dummy_0000000000";
env.STRIPE_WEBHOOK_SECRET ||= "whsec_dummy";
env.AWS_S3_BUCKET ||= "dummy-bucket";
env.AWS_REGION ||= "us-east-1";
for (const key of ["MONGODB_URI", "DATABASE_URL"]) delete env[key];

// --only=<text> runs just the groups whose name contains the text, e.g. --only=Playwright
const only = [...args].find((a) => a.startsWith("--only="))?.slice(7).toLowerCase();
const results = [];
for (const group of args.has("--smoke") ? SMOKE : GROUPS) {
  if (only && !group.name.toLowerCase().includes(only)) continue;
  const missing = group.files.filter((file) => !fs.existsSync(path.join(root, group.cwd, file)));
  if (missing.length) {
    results.push([group.name, `FAIL (missing: ${missing.join(", ")})`]);
    continue;
  }
  if (args.has("--list")) {
    results.push([group.name, `${group.files.length} file(s)${group.long ? ", skipped with --quick" : ""}`]);
    continue;
  }
  if (group.long && args.has("--quick")) {
    results.push([group.name, "skipped (--quick)"]);
    continue;
  }
  if (fs.existsSync(path.join(root, "backend", ".env"))) {
    console.error("backend/.env exists in this checkout. Call tests must not read real settings: run them from a checkout without it.");
    process.exit(2);
  }
  console.log(`\n=== ${group.name}`);
  const [bin, ...rest] = group.command(group.files);
  const run = spawnSync(bin, rest, { cwd: path.join(root, group.cwd), env, stdio: "inherit" });
  results.push([group.name, run.status === 0 ? "pass" : `FAIL (exit ${run.status ?? run.signal})`]);
}

console.log("\n=== call tests");
for (const [name, result] of results) console.log(`${result.padEnd(8)}  ${name}`);
process.exit(results.some(([, result]) => result.startsWith("FAIL")) ? 1 : 0);
