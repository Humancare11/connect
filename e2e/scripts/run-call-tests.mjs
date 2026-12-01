// One command for every call test:   npm run test:calls            (from e2e/)
//                                    npm run test:calls -- --quick  (without the long Playwright suite)
//                                    npm run test:calls -- --list   (only show what would run)
// Everything uses in-memory or throwaway local databases. Needs: dependencies installed in backend/, frontend/ and e2e/, Chromium,
// and (for the Playwright suite) mongod on PATH or in MONGOD_BIN, with ports 5000, 5173 and 27018 free. A long run: stay on power.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = new Set(process.argv.slice(2));
const node = (...rest) => [process.execPath, "--test", "--test-force-exit", ...rest];
const names = (dir, list, suffix) => list.map((name) => `${dir}/${name}${suffix}`);

const GROUPS = [
  {
    name: "frontend call unit tests",
    cwd: "frontend",
    files: [
      ...names("src/utils", ["adaptiveVideo", "callRoute", "callStatsSample", "directPinRunner", "doctorIceRestart", "iceRecoveryBudget", "keepLiveCall", "localMediaRecovery", "negotiationRules", "precallCheck", "remoteVideoWatch", "retryBackoff", "roomDenyRetry", "rtcIceConfig", "signalingGate", "slowConnectNotice", "socketLiveness"], ".test.mjs"),
      "tests/transcriptionCallScreenWiring.test.mjs",
    ],
    command: (files) => node(...files),
  },
  {
    name: "backend call unit tests",
    cwd: "backend",
    files: names("tests", ["appointmentRoomAccess", "appointmentRoomState", "callReportRecorder", "callRouteReport", "callStats", "captionRelay", "directCallAlerts", "directPinAttemptLimiter", "directPinCrypto", "directSessionToken", "inputGuards", "precallChecks", "presenceDown", "roomDenyReason", "socketErrorGuard", "socketInputValidation"], ".test.js"),
    command: (files) => node("--test-concurrency=3", "--test-timeout=600000", ...files),
  },
  {
    name: "backend signaling integration tests",
    cwd: "backend",
    files: names("tests/integration", ["callReport", "captions", "joinConfirm", "precall", "signaling"], ".itest.js"),
    command: (files) => node("--test-concurrency=1", "--test-timeout=300000", ...files),
  },
  {
    name: "two-browser call tests",
    cwd: "frontend",
    files: names("tests/e2e/videoCall", ["videoCall", "contextRefresh", "heldCall", "iceRestartGlare"], ".e2e.test.mjs"),
    command: (files) => node("--test-concurrency=1", "--test-timeout=300000", ...files),
  },
  {
    name: "Playwright call suite (e2e/)",
    cwd: "e2e",
    long: true,
    files: ["playwright.config.js"],
    // never pass --reporter: it would replace the reporters that save the failure logs
    command: () => [process.execPath, path.join("node_modules", "@playwright", "test", "cli.js"), "test"],
  },
];

// Per-run secrets for the throwaway stack; nothing is written to disk, and a value already set is left alone.
const env = { ...process.env };
env.JWT_SECRET ||= crypto.randomBytes(48).toString("hex");
for (const key of ["MONGODB_URI", "DATABASE_URL"]) delete env[key];

const results = [];
for (const group of GROUPS) {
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
