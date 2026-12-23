// One list of private pages (fix/uat-tracker-private-pages, brought into currency-bcd): the server's visitor tracker list is the same as the
// browser's shared list (frontend/src/privacy/privatePaths.js). Run: node --test tests/liveChatPrivatePaths.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { UNTRACKED_PREFIXES, isTrackablePath } = require("../services/liveChat/visitorNamespace");

test("the server's untracked pages are exactly the browser's private pages", async () => {
  const front = await import(pathToFileURL(path.join(__dirname, "../../frontend/src/privacy/privatePaths.js")).href);
  assert.deepEqual([...UNTRACKED_PREFIXES].sort(), [...front.PRIVATE_PATH_PREFIXES].sort());
});

test("private pages are never tracked: /profile, a call, a dashboard, white label, sign-in and payment; public pages are", () => {
  for (const p of ["/profile", "/video-call/abc", "/direct-video-call/x", "/user/appointments", "/doctor-dashboard", "/white-label/acme/appointments", "/white-label-company", "/login", "/doctor-login", "/adminauth", "/admin-dashboard", "/pay/tok123", "/payment-admin-login", "/services-prices"]) assert.equal(isTrackablePath(p), false, p);
  for (const p of ["/", "/doctors", "/doctors-note-online", "/cookies", "/doctor-register", "/blog/x"]) assert.equal(isTrackablePath(p), true, p);
});
