import { stopRespawnedBackend } from "./helpers/resilience.js";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import {
  LOCAL_MONGO_URI,
  LOCAL_PORTS,
  resolveEnv,
} from "./helpers/env.js";

const { staging, baseURL } = resolveEnv();

// One folder per run for the logs of failed tests (workers inherit this).
process.env.E2E_RUN_ID ||= new Date().toISOString().slice(0, 19).replace(/:/g, "-");

// On IPv4 or IPv6: "localhost" in the browser can be either (a dev server listening on [::1] only would be opened instead of ours).
const portInUse = async (port) => (await answers(port, "127.0.0.1")) || (await answers(port, "::1"));
function answers(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

let webServer;
// This file is evaluated again inside every worker process (TEST_WORKER_INDEX
// is set there) — the stack is already up by then, so only the main process
// checks ports and creates the temp DB dir.
const isMainProcess = process.env.TEST_WORKER_INDEX === undefined;
if (!staging && isMainProcess) {
  // A backend left by a restart test of an earlier run that crashed (its pid is on file): stop it before the port check.
  stopRespawnedBackend();
  // Fail fast instead of silently reusing a dev server that is wired to a
  // shared/real database — the local stack must be the one WE start.
  for (const [name, port] of Object.entries(LOCAL_PORTS)) {
    if (await portInUse(port)) {
      throw new Error(
        `Port ${port} (${name}) is already in use. Stop whatever is using it, ` +
          `or point the tests at an existing environment with E2E_BASE_URL.`,
      );
    }
  }

  const mongod = process.env.MONGOD_BIN || "mongod";
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), "hcc-e2e-mongo-"));

  webServer = [
    {
      // Throwaway MongoDB (fresh temp dir every run, not the app's real DB).
      command: `"${mongod}" --dbpath "${dbPath}" --port ${LOCAL_PORTS.mongo} --bind_ip 127.0.0.1 --wiredTigerCacheSizeGB 0.25`,
      port: LOCAL_PORTS.mongo,
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      command: "node server.js",
      cwd: "../backend",
      stdout: "pipe", // so a failed test can keep the backend log
      url: `http://127.0.0.1:${LOCAL_PORTS.backend}/api/rtc/ice-servers`, // 401 == up
      timeout: 120_000,
      reuseExistingServer: false,
      env: {
        NODE_ENV: "development",
        PORT: String(LOCAL_PORTS.backend),
        // dotenv never overrides variables that are already set, so these win
        // over backend/.env — the backend talks to the throwaway DB only, and
        // outbound mail is pointed at a dead local port.
        MONGO_URI: LOCAL_MONGO_URI,
        FRONTEND_URL: baseURL,
        SMTP_HOST: "127.0.0.1",
        SMTP_PORT: "1",
        // Test-only: shortens the access-token lifetime so the session-
        // refresh e2e tests can exercise real expiry in seconds instead of
        // waiting out the real 15 minutes. Empty/unset in a normal run —
        // see verifyToken.js's own gate, which additionally refuses this
        // override outright in production regardless of what's set here.
        ACCESS_TOKEN_TTL: process.env.ACCESS_TOKEN_TTL || "",
      },
    },
    {
      command: `npm run dev -- --port ${LOCAL_PORTS.frontend} --strictPort`,
      cwd: "../frontend",
      url: baseURL,
      timeout: 120_000,
      reuseExistingServer: false,
      // Frontend .env leaves VITE_API_URL empty, so Vite proxies /api and
      // /socket.io to http://localhost:5000 — the backend started above.
      // The tests read the app's "[RETRY-DEBUG]" console lines, which are off
      // unless this is set.
      env: { VITE_RETRY_DEBUG: "true", VITE_RTC_FAST_RECONNECT: process.env.VITE_RTC_FAST_RECONNECT ?? "1", VITE_RTC_PRECALL_BLOCK: process.env.VITE_RTC_PRECALL_BLOCK ?? "1" },
    },
  ];
}

// E2E_PROJECTS=chromium,firefox,webkit,android runs the same specs on those
// browsers. Unset: the single Chromium setup below, as before.
const PROJECTS = {
  chromium: { use: { browserName: "chromium" } },
  firefox: {
    use: {
      browserName: "firefox",
      launchOptions: {
        firefoxUserPrefs: {
          "media.navigator.streams.fake": true,
          "media.navigator.permission.disabled": true,
          "media.peerconnection.ice.loopback": true,
          "media.peerconnection.ice.obfuscate_host_addresses": false,
          // No proxy to stop outside traffic here (as the Chromium flag below does):
          // with one, Firefox cannot connect the two browsers' media at all.
        },
      },
    },
  },
  webkit: { use: { ...devices["iPhone 13"], launchOptions: {} } },
  android: { use: { ...devices["Pixel 7"] } },
};
const projects = String(process.env.E2E_PROJECTS || "")
  .split(",")
  .map((name) => name.trim())
  .filter(Boolean)
  .map((name) => ({ name, ...PROJECTS[name] }));

export default defineConfig({
  ...(projects.length ? { projects } : {}),
  testDir: "./tests",
  outputDir: "test-results/.pw",
  globalSetup: "./global-setup.js",
  globalTeardown: "./global-teardown.js",
  // One appointment / one doctor / one patient are shared, so tests must not
  // overlap.
  fullyParallel: false,
  // Default to one test at a time — this suite reuses shared server-side
  // state (one appointment/doctor/patient, and several tests intentionally
  // race two-or-more browser contexts against the same signaling room), so
  // running tests in parallel isn't just slower, it produces flaky failures
  // that have nothing to do with the app (cross-test state collisions, and
  // plain resource contention slowing down timing-sensitive assertions).
  // Override with E2E_WORKERS=<n> for a deliberate parallel run.
  workers: process.env.E2E_WORKERS ? Number(process.env.E2E_WORKERS) : 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  reporter: [
    ["list"],
    ["./reporters/summary-reporter.js"],
    ["./reporters/failure-logs-reporter.js"],
    ["html", { outputFolder: "test-results/html-report", open: "never" }],
  ],
  use: {
    baseURL,
    headless: true,
    launchOptions: {
      args: [
        "--use-fake-ui-for-media-stream",
        "--use-fake-device-for-media-stream",
        // Expose real host ICE candidates (no mDNS obfuscation) so two
        // browsers on one machine connect directly without needing TURN.
        "--disable-features=WebRtcHideLocalIpsWithMdns",
        // No test traffic may leave this machine: every host except localhost
        // fails to resolve at once (fonts, Tag Manager, Clarity, Stripe, PayPal,
        // the LiveChat CDN ...). Results then cannot depend on the real network or
        // its DNS. Applies to every context, popup, tab and iframe this browser
        // opens. Proven by tests/tracker-block.spec.js.
        "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1, EXCLUDE [::1]",
      ],
    },
  },
  webServer,
});
