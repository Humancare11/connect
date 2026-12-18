// Two REAL, separate Chromium processes (separate profiles: no shared
// localStorage, cookies or cache) with fake camera and microphone, for the
// real-browser direct-call test (tests/real-direct-call.spec.js).
//
// Secrets: the PINs and the room links come from environment variables only.
// Nothing here prints, stores or screenshots them: every text that is saved
// goes through scrub(), socket payloads are recorded as a whitelist of fields,
// and screenshots mask the PIN boxes.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

export const RESULTS = path.resolve("test-results", "real", new Date().toISOString().slice(0, 19).replace(/:/g, "-"));

const ENV_NAMES = ["DVC_URL_IN", "DVC_URL_CO", "DVC_DOCTOR_PIN", "DVC_PATIENT_PIN"];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function realEnv() {
  const missing = ENV_NAMES.filter((n) => !process.env[n]);
  if (missing.length) throw new Error(`set these environment variables first: ${missing.join(", ")}`);
  return {
    urlIn: process.env.DVC_URL_IN.trim(),
    urlCo: process.env.DVC_URL_CO.trim(),
    doctorPin: process.env.DVC_DOCTOR_PIN.trim(),
    patientPin: process.env.DVC_PATIENT_PIN.trim(),
  };
}

let secrets = [];
export const setSecrets = (list) => {
  secrets = list.filter(Boolean);
};
const roomIdOf = (url) => (String(url).match(/direct-video-call\/([0-9a-f]{8,})/i) || [])[1] || "";
export function scrub(text) {
  let out = String(text ?? "");
  for (const s of secrets) out = out.split(s).join("******");
  // Room ids and tokens: keep the first 8 characters only.
  out = out.replace(/\b([0-9a-f]{8})[0-9a-f]{16,}\b/gi, "$1…");
  out = out.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "<token>");
  return out;
}

// ── Page-side tracking (test browser only) ──────────────────────────────────
const TRACK_PCS = () => {
  if (window.__e2e) return;
  const Orig = window.RTCPeerConnection;
  window.__e2e = { pcs: [], Orig };
  window.RTCPeerConnection = class extends Orig {
    constructor(...args) {
      super(...args);
      window.__e2e.pcs.push(this);
    }
  };
};

// ── Socket.IO packets seen on the wire ──────────────────────────────────────
// The UAT build is bundled, so the page's socket cannot be imported. The
// packets are read from the websocket frames and the polling responses.
const WHITELIST = ["roomId", "role", "isInitiator", "resumedCall", "code", "reason", "name", "msg"];
function parsePackets(raw) {
  const out = [];
  for (const piece of String(raw).split("\x1e")) {
    const m = piece.match(/^4[24]\d*(?:\/[^,]*,)?\d*(\[.*)$/s);
    if (!m) continue;
    try {
      const arr = JSON.parse(m[1]);
      if (typeof arr[0] !== "string") continue;
      const p = arr[1] && typeof arr[1] === "object" ? arr[1] : {};
      const summary = {};
      for (const k of WHITELIST) if (p[k] !== undefined) summary[k] = typeof p[k] === "string" ? scrub(p[k]).slice(0, 80) : p[k];
      out.push({ name: arr[0], summary });
    } catch {
      /* partial frame */
    }
  }
  return out;
}

const CONSOLE_FILTER = /network-recovery|socket|room|signal|not_in_room|signaling-error|ice|reconnect|direct-video-call/i;

export class Party {
  constructor(label, run) {
    this.label = label;
    this.run = run;
    this.events = []; // { t, dir, name, summary }
    this.console = [];
    this.pageErrors = [];
  }

  async open({ headless = false, blackhole = false } = {}) {
    this.browser = await chromium.launch({
      headless,
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        "--disable-features=WebRtcHideLocalIpsWithMdns",
      ],
    });
    this.context = await this.browser.newContext({ permissions: ["camera", "microphone"], viewport: { width: 1000, height: 720 } });
    await this.context.addInitScript(TRACK_PCS);
    // No test traffic to analytics or the chat vendor.
    await this.context.route(/googletagmanager\.com|google-analytics\.com|livechatinc\.com/, (route) => route.abort());
    // Half-open sockets, like a phone that changed network: the websocket stays
    // "open" for the page and the server, but nothing crosses any more. Only the
    // connections that exist when blackholeNow() is called go dead; a new
    // connection (after the reconnect) is proxied normally.
    this.wsProxies = [];
    if (blackhole) {
      await this.context.routeWebSocket(/\/socket\.io\//, (ws) => {
        const server = ws.connectToServer();
        const proxy = { dead: false, page: ws, server };
        this.wsProxies.push(proxy);
        ws.onMessage((m) => !proxy.dead && server.send(m));
        server.onMessage((m) => !proxy.dead && ws.send(m));
        // A dead connection's close never reaches the server either: it keeps the
        // old socket until its own ping timeout.
        ws.onClose(() => !proxy.dead && server.close());
      });
    }
    this.page = await this.context.newPage();
    this.redirects = [];
    const t0 = () => ((Date.now() - this.run.t0) / 1000).toFixed(1);
    this.page.on("console", (msg) => {
      const text = scrub(msg.text());
      if (CONSOLE_FILTER.test(text)) this.console.push(`+${t0()}s [${msg.type()}] ${text.slice(0, 400)}`);
    });
    this.page.on("pageerror", (e) => this.pageErrors.push(`+${t0()}s ${scrub(e.message).slice(0, 300)}`));
    this.page.on("websocket", (ws) => {
      const take = (dir) => (frame) => {
        if (typeof frame.payload !== "string") return;
        for (const p of parsePackets(frame.payload)) this.events.push({ t: Number(t0()), dir, ...p });
      };
      ws.on("framereceived", take("in"));
      ws.on("framesent", take("out"));
    });
    this.page.on("response", async (res) => {
      const url = res.url();
      if (!url.includes("/socket.io/")) return;
      try {
        if (res.request().method() !== "GET") return;
        for (const p of parsePackets(await res.text())) this.events.push({ t: Number(t0()), dir: "in", ...p });
      } catch {
        /* body gone */
      }
    });
    this.page.on("framenavigated", (frame) => {
      if (frame === this.page.mainFrame()) this.redirects.push(scrub(frame.url()).replace(/\?.*$/, ""));
    });
    return this;
  }

  // Closes the newest websocket for the page. Clean: the server sees it close too.
  // Half-open: the server keeps the old connection until its ping timeout.
  dropSocket({ halfOpen }) {
    const proxy = this.wsProxies.filter((p) => !p.dead).pop();
    if (!proxy) throw new Error(`${this.label}: no websocket to drop`);
    proxy.dead = true;
    if (!halfOpen) proxy.server.close();
    proxy.page.close();
  }

  blackholeNow() {
    for (const p of this.wsProxies) p.dead = true;
  }

  // The app saw its own camera or microphone track end (its console says so).
  mediaDied() {
    return this.console.some((line) => /local_media_(problem_detected|recovery_gave_up)/.test(line));
  }

  mediaOutcome() {
    const last = [...this.console].reverse().find((line) => /local_media_(problem_detected|recovered|recovery_gave_up)/.test(line));
    return /local_media_recovered/.test(last || "") ? "recovered" : "did not come back";
  }

  seen(name, dir = "in") {
    return this.events.filter((e) => e.name === name && e.dir === dir);
  }

  async goto(url) {
    this.redirects = [];
    await this.page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
  }

  async enterPin(pin) {
    const boxes = this.page.locator(".dvcall-pin-boxes input").first();
    await boxes.waitFor({ timeout: 30_000 });
    await boxes.click();
    await this.page.keyboard.type(pin);
    await this.page.getByRole("button", { name: "Continue" }).click();
    // This PIN may still be held by an earlier browser: take it over.
    const takeover = this.page.getByRole("button", { name: /Disconnect other device and join here/ });
    const prejoin = this.page.getByRole("button", { name: /Join now|^Join/ }).first();
    // The loser of the race must not be left rejecting on its own timeout
    // (that surfaced as a failure of whatever scenario was running 15 s later).
    const which = await Promise.race([
      takeover.waitFor({ timeout: 15_000 }).then(() => "takeover", () => null),
      prejoin.waitFor({ timeout: 15_000 }).then(() => "prejoin", () => null),
    ]);
    if (which === null) throw new Error("after the PIN: neither the takeover question nor the Join button appeared");
    if (which === "takeover") {
      await takeover.click();
      await prejoin.waitFor({ timeout: 15_000 });
    }
  }

  async clickJoin() {
    await this.page.getByRole("button", { name: /Join now|^Join/ }).first().click({ timeout: 20_000 });
  }

  // Link -> PIN -> Join. Returns once the page asked to join.
  async joinWithPin(url, pin) {
    await this.goto(url);
    await this.enterPin(pin);
    await this.clickJoin();
  }

  async origin() {
    return this.page.evaluate(() => location.origin);
  }

  // What the page shows right now.
  async screen() {
    return this.page.evaluate(() => {
      const t = (sel) => document.querySelector(sel)?.textContent?.trim() || "";
      return {
        title: t(".hc-vc__waiting-title"),
        sub: t(".hc-vc__waiting-sub"),
        label: t(".hc-vc__infobar-name"),
        banner: [...document.querySelectorAll(".hc-vc__reconnect-stalled-notice")].map((n) => n.textContent.trim()).join(" | "),
        heading: t("h1, h2"),
      };
    });
  }

  async save(name) {
    fs.mkdirSync(RESULTS, { recursive: true });
    fs.writeFileSync(path.join(RESULTS, `${name}-${this.label}.console.log`), `${this.console.join("\n")}\n${this.pageErrors.map((l) => `[pageerror] ${l}`).join("\n")}\n`);
    fs.writeFileSync(
      path.join(RESULTS, `${name}-${this.label}.events.json`),
      JSON.stringify(this.events.map((e) => ({ ...e, summary: JSON.parse(scrub(JSON.stringify(e.summary))) })), null, 1),
    );
  }

  async screenshot(name) {
    if (!this.page || this.page.isClosed()) return;
    fs.mkdirSync(RESULTS, { recursive: true });
    await this.page
      .screenshot({ path: path.join(RESULTS, `${name}-${this.label}.png`), mask: [this.page.locator(".dvcall-pin-boxes")] })
      .catch(() => {});
  }

  async close() {
    await this.context?.close().catch(() => {});
    await this.browser?.close().catch(() => {});
  }
}

export async function newRun() {
  fs.mkdirSync(RESULTS, { recursive: true });
  return { t0: Date.now() };
}

export const secondsSince = (t) => Number(((Date.now() - t) / 1000).toFixed(1));
export { roomIdOf };

// Appends one scenario row to the summary files (md + json).
const rows = [];
export function record(row) {
  rows.push(row);
  fs.mkdirSync(RESULTS, { recursive: true });
  fs.writeFileSync(path.join(RESULTS, "summary.json"), scrub(JSON.stringify(rows, null, 1)));
  const md = ["| scenario | result | seconds | notes |", "|---|---|---|---|", ...rows.map((r) => `| ${r.scenario} | ${r.result} | ${r.seconds ?? ""} | ${String(r.notes ?? "").replace(/\|/g, "/")} |`)];
  fs.writeFileSync(path.join(RESULTS, "summary.md"), scrub(`${md.join("\n")}\n`));
}
