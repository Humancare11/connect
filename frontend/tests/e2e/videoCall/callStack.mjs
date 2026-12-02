// Shared set-up of the browser tests that use the harness page: the REAL backend (node server.js + in-memory MongoDB), a Vite
// dev server for the REAL call pages, and Chromium with a fake camera and microphone.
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
export let skipReason = "";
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

// No test traffic may reach analytics or visitor tracking: same rule as e2e/playwright.config.js.
const BLOCKED = ["googletagmanager.com", "livechatinc.com"].flatMap((host) => [`MAP ${host} ~NOTFOUND`, `MAP *.${host} ~NOTFOUND`]).join(", ");

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.once("error", reject);
  srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
});

export async function startCallStack({ graceMs, transcription = false } = {}) {
  const emptyEnvDir = fs.mkdtempSync(path.join(os.tmpdir(), "hc-empty-env-")); // never read the developer's real .env files
  const vitePort = await freePort();
  const url = `http://127.0.0.1:${vitePort}`;
  const stack = await startStack({ env: { FRONTEND_URL: url, CORS_ALLOWED_ORIGINS: url, TRANSCRIPTION_ENABLED: String(transcription), TRANSCRIPT_MODE: "notice" }, ...(graceMs ? { graceMs } : {}) });
  const vite = await createServer({
    configFile: false,
    root: frontendRoot,
    envDir: emptyEnvDir,
    logLevel: "silent",
    plugins: [reactPlugin(), tailwind()],
    define: {
      "import.meta.env.VITE_API_URL": JSON.stringify(""),
      "import.meta.env.VITE_TRANSCRIPTION_ENABLED": JSON.stringify(String(transcription)),
      __API_URL__: JSON.stringify(stack.baseUrl),
    },
    optimizeDeps: { entries: ["tests/e2e/videoCall/harness/index.html"] },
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
  const browser = await chromium.launch({
    executablePath: findBrowser(),
    headless: true,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
      "--disable-features=WebRtcHideLocalIpsWithMdns",
      `--host-resolver-rules=${BLOCKED}`,
    ],
  });

  const logs = [];

  // role: "doctor" | "patient" are signed in; anything else is a guest without a session
  // countRenders: true counts, in window.__renders, how many times each React component function rendered (a stand-in for the
  // React DevTools hook, installed before the app loads).
  async function open(role, callPath, query = "", { countRenders = false } = {}) {
    const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, permissions: ["camera", "microphone"] });
    if (countRenders) {
      await context.addInitScript(() => {
        window.__renders = {};
        const PERFORMED_WORK = 1;
        window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
          supportsFiber: true,
          renderers: new Map(),
          inject() { return 1; },
          checkDCE() {},
          onCommitFiberUnmount() {},
          onPostCommitFiberRoot() {},
          onCommitFiberRoot(_id, root) {
            const stack = [root.current];
            while (stack.length) {
              const fiber = stack.pop();
              if (fiber.sibling) stack.push(fiber.sibling);
              if (fiber.child) stack.push(fiber.child);
              const name = typeof fiber.type === "function" ? fiber.type.name : "";
              if (name && fiber.flags & PERFORMED_WORK) window.__renders[name] = (window.__renders[name] || 0) + 1;
            }
          },
        };
      });
    }
    if (role === "doctor" || role === "patient") {
      const res = await context.request.post(url + (role === "doctor" ? "/api/doctor/login" : "/api/auth/login"), { data: stack.creds[role] });
      if (!res.ok()) throw new Error(`${role} login failed: ${res.status()}`);
    }
    const page = await context.newPage();
    page.on("pageerror", (e) => logs.push(`[${role}] PAGEERROR ${e}`));
    page.on("console", (m) => logs.push(`[${role}] ${m.type()}: ${m.text().slice(0, 300)}`));
    await page.goto(`${url}/tests/e2e/videoCall/harness/index.html?path=${encodeURIComponent(callPath)}&query=${encodeURIComponent(query)}`);
    return page;
  }

  async function stop() {
    await browser.close();
    await vite.close();
    await stack.stop();
    fs.rmSync(emptyEnvDir, { recursive: true, force: true });
  }

  return { stack, open, stop, logs };
}

// What the call looks like from one page.
export const snapshot = (page) => page.evaluate(async () => {
  const pcs = window.__pcs;
  const open = pcs.filter((pc) => pc.signalingState !== "closed");
  let bytes = 0;
  for (const pc of open) {
    const stats = await pc.getStats();
    stats.forEach((s) => { if (s.type === "inbound-rtp") bytes += s.bytesReceived || 0; });
  }
  const count = (event) => window.__emits.filter((e) => e === event).length;
  return {
    peerConnections: pcs.length,
    openPeerConnections: open.length,
    states: open.map((pc) => pc.connectionState),
    inboundBytes: bytes,
    joins: count("join-appointment-room") + count("join-direct-room"),
    leaves: count("leave-appointment-room") + count("leave-direct-room"),
    path: window.location.pathname,
  };
});

// connected = an open connection that says so, and media still arriving
export async function waitConnected(page, timeout = 60000) {
  await page.waitForFunction(() => window.__pcs.some((pc) => pc.connectionState === "connected"), null, { timeout });
  await waitMediaFlowing(page, timeout);
}

export async function waitMediaFlowing(page, timeout = 30000) {
  const end = Date.now() + timeout;
  let last = (await snapshot(page)).inboundBytes;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, 1000));
    const now = (await snapshot(page)).inboundBytes;
    if (now > last) return;
    last = now;
  }
  throw new Error("no media arriving");
}
