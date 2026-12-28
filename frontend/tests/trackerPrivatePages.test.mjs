// Google Tag Manager (and the Clarity recording it loads) and the LiveChat Text widget stay off private pages:
//   - a move inside the app from a public page (GTM loaded) to a private page shows nothing and reloads once;
//   - a page that opened private, or a call page on screen, is never reloaded;
//   - the Text widget renders on public pages only.
// The React guards are rendered through Vite (as in the browser), with the widget package replaced by a stub.
// Run: node --test tests/trackerPrivatePages.test.mjs  (from frontend/).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(here, "..", "src");
const read = (...parts) => fs.readFileSync(path.join(src, ...parts), "utf8");

let vite;
let guards;
let gtm;
before(async () => {
  process.env.VITE_LIVECHAT_ENABLED = "false";
  vite = await createServer({
    configFile: false,
    logLevel: "silent",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
    resolve: { alias: { "@livechat/widget-react": path.join(here, "stubs", "livechatTextWidget.jsx") } },
    plugins: [(await import("@vitejs/plugin-react")).default()],
  });
  guards = await vite.ssrLoadModule("/src/analytics/PrivacyGuards.jsx");
  gtm = await vite.ssrLoadModule("/src/analytics/gtm.js");
});
after(async () => {
  delete globalThis.window;
  await vite?.close();
});

// A browser window as the guards see it after an in-app move to `path`.
const setWindow = (path, { gtmLoaded }) => {
  const win = {
    reloads: 0,
    __gtmLoaded: gtmLoaded,
    location: { pathname: path, search: "", reload() { win.reloads += 1; } },
    performance: { timeOrigin: Date.now() - 60_000 },
    sessionStorage: { getItem: () => null, setItem() {} },
  };
  globalThis.window = win;
  return win;
};

const PAGE = createElement("p", { id: "page" }, "page");
const gate = (path) =>
  renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(guards.PrivacyReloadGate, null, PAGE)));
const widget = (path) =>
  renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [path] }, createElement(guards.PublicTextWidget, { organizationId: "org-1" })));

test("public -> private with GTM loaded: the private page does not render (the page reloads first)", () => {
  for (const p of ["/profile", "/user/dashboard", "/video-call/appt1", "/direct-video-call/r1", "/doctor-dashboard", "/admin-dashboard"]) {
    setWindow(p, { gtmLoaded: true });
    assert.equal(gate(p), "", p);
  }
});

test("a page that opened private (GTM never loaded) renders normally, no reload", () => {
  for (const p of ["/profile", "/user/dashboard", "/video-call/appt1", "/doctor-dashboard"]) {
    setWindow(p, { gtmLoaded: false });
    assert.match(gate(p), /id="page"/, p);
  }
});

test("public pages render normally with GTM loaded", () => {
  for (const p of ["/", "/about-us", "/appointment-booking"]) {
    setWindow(p, { gtmLoaded: true });
    assert.match(gate(p), /id="page"/, p);
  }
});

test("while a call page is on screen the gate never hides the page or reloads", () => {
  setWindow("/video-call/appt1", { gtmLoaded: true });
  const leave = gtm.callPageMounted();
  try {
    assert.match(gate("/video-call/appt1"), /id="page"/);
    assert.match(gate("/user/dashboard"), /id="page"/);
  } finally {
    leave();
  }
});

test("prerender (no window): the gate renders the page", () => {
  delete globalThis.window;
  assert.match(gate("/user/dashboard"), /id="page"/);
});

test("the LiveChat Text widget renders on public pages only", () => {
  delete globalThis.window;
  for (const p of ["/", "/about-us", "/doctors/123-dr-x", "/appointment-booking"]) assert.match(widget(p), /data-test-text-widget="org-1"/, p);
  for (const p of ["/profile", "/user/dashboard", "/video-call/a", "/direct-video-call/r", "/doctor-dashboard", "/admin-dashboard",
    "/superadmin-dashboard", "/employee-dashboard", "/partner-dashboard", "/white-label/acme/home", "/login", "/pay/tok"]) {
    assert.equal(widget(p), "", p);
  }
});

test("wiring: the gate wraps the app, call pages are marked, the widget goes through the guard", () => {
  const app = read("App.jsx");
  assert.match(app, /<PrivacyReloadGate>\s*<AppLayout \/>\s*<\/PrivacyReloadGate>/);
  assert.match(app, /<CallPageMark>\s*<CallErrorBoundary>\s*<VideoCall \/>/);
  assert.match(app, /<CallPageMark>\s*<CallErrorBoundary>\s*<DirectVideoCall \/>/);
  assert.match(app, /<PublicTextWidget organizationId=/);
  assert.doesNotMatch(app, /<TextWidget\b/, "the Text widget is never rendered directly");
  assert.doesNotMatch(app, /from "@livechat\/widget-react"/);
  assert.match(read("pages", "whiteLabel", "WhiteLabelCall.jsx"), /<CallPageMark>[\s\S]*<VideoCall [\s\S]*<\/CallPageMark>/);
});
