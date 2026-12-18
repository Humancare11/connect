process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");
const kit = require("./helpers/whiteLabelKit");
const User = require("../models/User");
const Session = require("../models/Session");
const { signAccessToken } = require("../middleware/verifyToken");
const { isBlockedForWhiteLabel } = require("../middleware/blockWhiteLabelSessions");

const MOUNTS = {
  "/api/auth": "../routes/auth",
  "/api/payments": "../routes/payments",
  "/api/razorpay": "../routes/razorpay",
  "/api/paypal": "../routes/paypal",
  "/api/appointments": "../routes/appointments",
  "/api/category-consultation": "../routes/categoryConsultation",
  "/api/tickets": "../routes/tickets",
  "/api/medical": "../routes/medical",
};

let env, wlToken, normalToken, wlUserId;
before(async () => {
  env = await kit.start({ mount: (app) => { for (const [at, file] of Object.entries(MOUNTS)) app.use(at, require(file)); } });
  process.env.WHITE_LABEL_ENV = "staging";
  const { partner, key } = await kit.makePartner();
  const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key) } });
  wlToken = res.body.accessToken;
  wlUserId = res.body.user.id;
  const normal = await User.create({ name: "Normal", email: `normal${Date.now()}@example.com`, password: "x", role: "user" });
  const session = await Session.create({ userId: String(normal._id), role: "user", expiresAt: new Date(Date.now() + 3600e3) });
  normalToken = signAccessToken(normal, session._id);
});
after(async () => { await env.stop(); });
beforeEach(() => { process.env.WHITE_LABEL_ENV = "staging"; });

const CODE = "not_available_in_white_label";
const refused = (res) => res.status === 403 && res.body?.code === CODE;

// Every account / money action a white label session must not reach.
const BLOCKED = [
  ["POST", "/api/payments/create-intent"],
  ["POST", "/api/payments/create-intent-by-amount"],
  ["POST", "/api/payments/payment-links/sometoken/create-intent"],
  ["POST", "/api/payments/payment-links/sometoken/confirm"],
  ["POST", "/api/razorpay/create-order"],
  ["POST", "/api/paypal/create-order"],
  ["POST", "/api/paypal/create-order-by-amount"],
  ["POST", "/api/paypal/capture-order"],
  ["POST", "/api/appointments"],
  ["POST", "/api/category-consultation"],
  ["PUT", "/api/auth/update-profile"],
  ["PUT", "/api/auth/patient-details"],
  ["PUT", "/api/auth/change-password"],
  ["POST", "/api/auth/account-delete-request"],
  ["POST", "/api/auth/account-delete-request/cancel"],
  ["POST", "/api/auth/send-forgot-otp"],
  ["POST", "/api/auth/verify-forgot-otp"],
  ["POST", "/api/auth/reset-password"],
  ["POST", "/api/auth/google"],
  ["POST", "/api/auth/google-doctor"],
  ["POST", "/api/tickets/user/create"],
];

describe("white label sessions are refused on account and payment endpoints", () => {
  for (const [method, url] of BLOCKED) {
    test(`${method} ${url}`, async () => {
      const wl = await kit.call(env.base, method, url, { body: {}, token: wlToken });
      assert.ok(refused(wl), `white label got ${wl.status} ${JSON.stringify(wl.body)}`);
      // A normal user is never stopped by this guard (the route itself may answer 400/401/500 to an empty body).
      const normal = await kit.call(env.base, method, url, { body: {}, token: normalToken });
      assert.ok(!refused(normal), `normal user was refused by the white label guard on ${url}`);
    });
  }

  test("the same token in a cookie is refused too", async () => {
    const res = await fetch(`${env.base}/api/payments/create-intent`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `userToken=${wlToken}`, "x-forwarded-for": "10.9.9.9" },
      body: "{}",
    });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).code, CODE);
  });

  test("case and trailing-slash variants cannot get around it", async () => {
    for (const url of ["/API/Payments/create-intent", "/api/payments/create-intent/", "/api/PayPal/capture-order?x=1", "/api/Auth/Change-Password"]) {
      const res = await kit.call(env.base, "POST", url, { body: {}, token: wlToken });
      assert.ok(refused(res) || res.status === 404, `${url} -> ${res.status}`);
      if (res.status !== 404) assert.ok(refused(res), url);
    }
    const put = await kit.call(env.base, "PUT", "/api/auth/Update-Profile/", { body: {}, token: wlToken });
    assert.ok(refused(put));
  });

  test("an expired or forged marker does not matter: only a validly signed wl claim counts", async () => {
    const forged = jwt.sign({ id: wlUserId, role: "user", sid: "x", wl: true }, "some-other-secret", { expiresIn: 60 });
    const res = await kit.call(env.base, "POST", "/api/payments/create-intent", { body: {}, token: forged });
    assert.ok(!refused(res), "guard ignores a token it cannot verify; the route's own auth answers 401");
    assert.equal(res.status, 401);
  });
});

describe("what a white label session may still do", () => {
  test("it can read its own data through the normal APIs", async () => {
    for (const [method, url] of [["GET", "/api/auth/me"], ["GET", "/api/payments/mine"], ["GET", "/api/medical/my-prescriptions"], ["GET", "/api/medical/my-certificates"], ["GET", "/api/appointments/mine"]]) {
      const res = await kit.call(env.base, method, url, { token: wlToken });
      assert.ok(!refused(res), `${url} was refused`);
      assert.equal(res.status, 200, `${url} -> ${res.status}`);
    }
  });

  test("the white label API itself is not guarded", async () => {
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me", { token: wlToken })).status, 200);
  });

  test("the white label token has the marker; a normal token and the refreshed token behave as expected", async () => {
    assert.equal(jwt.decode(wlToken).wl, true);
    assert.equal(jwt.decode(normalToken).wl, undefined);
    assert.equal(jwt.decode(wlToken).role, "user");
  });

  test("a refreshed white label token is marked as well", async () => {
    const { partner, key } = await kit.makePartner();
    const s = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key) } });
    const r = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.body.refreshToken } });
    assert.equal(jwt.decode(r.body.accessToken).wl, true);
    assert.ok(refused(await kit.call(env.base, "POST", "/api/razorpay/create-order", { body: {}, token: r.body.accessToken })));
  });

  test("extra claims can never override the core ones", () => {
    const user = { _id: "u1", email: "a@b.c", role: "user" };
    const decoded = jwt.decode(signAccessToken(user, "s1", { id: "attacker", role: "admin", wl: true }));
    assert.equal(decoded.id, "u1");
    assert.equal(decoded.role, "user");
  });
});

describe("rule table", () => {
  test("blocked and allowed combinations", () => {
    const yes = [["POST", "/api/payments/x"], ["DELETE", "/api/payments/x"], ["GET", "/api/razorpay/x"], ["POST", "/api/appointments"], ["POST", "/api/appointments/"], ["PUT", "/api/auth/update-profile?a=1"]];
    const no = [["GET", "/api/payments/mine"], ["GET", "/api/appointments"], ["GET", "/api/appointments/mine"], ["POST", "/api/appointments/abc/confirm"], ["POST", "/api/auth/login"], ["POST", "/api/auth/logout"], ["GET", "/api/auth/me"], ["POST", "/api/upload/presign"], ["POST", "/api/white-label/session"], ["POST", "/api/paymentsx"], ["GET", "/api/tickets/user/my"]];
    for (const [m, u] of yes) assert.equal(isBlockedForWhiteLabel(m, u), true, `${m} ${u}`);
    for (const [m, u] of no) assert.equal(isBlockedForWhiteLabel(m, u), false, `${m} ${u}`);
  });
});

describe("the guard cannot be forgotten", () => {
  test("server.js mounts it before any route", () => {
    const src = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
    const guard = src.indexOf('require("./middleware/blockWhiteLabelSessions")');
    const firstMount = src.indexOf('app.use("/api/auth"');
    assert.ok(guard > 0 && firstMount > 0 && guard < firstMount);
    assert.ok(src.indexOf('require("./middleware/blockWhiteLabelSessions")') > src.indexOf('require("cookie-parser")()'), "after cookie-parser, which it needs");
  });

  // Every state-changing route of the guarded routers is either blocked above or listed here after review. A new route
  // (a new payment method, a new profile action) fails this test until someone decides which it is.
  const REVIEWED_ALLOWED = new Set([
    // Not usable with a patient session at all (the route's own auth wants a doctor/admin/employee/partner token or none).
    "POST /api/auth/send-register-otp", "POST /api/auth/register", "POST /api/auth/register-draft", "POST /api/auth/login",
    "POST /api/auth/refresh", "POST /api/auth/logout", "POST /api/auth/admin-login", "POST /api/auth/payment-admin-login",
    "POST /api/auth/admin-logout", "POST /api/auth/employee-admin-login", "POST /api/auth/employee-admin-logout",
    "POST /api/auth/partner-login", "POST /api/auth/partner-logout", "_ALL /api/auth/doctor-register", "_ALL /api/auth/doctor-login", // retired on uat: they answer 410 to any method
    "POST /api/payments/admin/payment-links", "POST /api/payments/admin/payment-links/:id/invoice/send-email", "POST /api/payments/admin/payment-links/:id/invoice",
    "PUT /api/appointments/:id/confirm", "PUT /api/appointments/:id/complete", "PUT /api/appointments/:id/admin-complete", "PUT /api/appointments/:id/reopen",
    "PUT /api/appointments/:id/cancel", "PUT /api/appointments/:id/change-doctor",
    "PATCH /api/category-consultation/:id/assign", "PATCH /api/category-consultation/:id/assign-doctor", "PATCH /api/category-consultation/:id/status", "DELETE /api/category-consultation/:id",
    "POST /api/tickets/create", "POST /api/tickets/:id/reply", "POST /api/tickets/:id/admin-reply", "PUT /api/tickets/:id/close",
    "POST /api/tickets/user/:id/admin-reply", "PUT /api/tickets/user/:id/close", "PUT /api/tickets/:id/resolve", "PUT /api/tickets/user/:id/resolve",
    "POST /api/medical/prescriptions", "POST /api/medical/certificates",
  ]);

  const routesOf = (mountAt, file) =>
    require(file).stack.filter((l) => l.route).flatMap((l) =>
      Object.keys(l.route.methods).filter((m) => l.route.methods[m]).map((m) => ({ method: m.toUpperCase(), url: `${mountAt}${l.route.path === "/" ? "" : l.route.path}` })));

  test("no state-changing route in the guarded routers is unreviewed", () => {
    const unreviewed = [];
    for (const [mountAt, file] of Object.entries(MOUNTS)) {
      for (const { method, url } of routesOf(mountAt, file)) {
        if (["GET", "HEAD", "OPTIONS"].includes(method)) continue;
        const concrete = url.replace(/:[A-Za-z]+/g, "x");
        if (isBlockedForWhiteLabel(method, concrete)) continue;
        if (REVIEWED_ALLOWED.has(`${method} ${url}`)) continue;
        unreviewed.push(`${method} ${url}`);
      }
    }
    assert.deepEqual(unreviewed, [], "decide: add a rule to middleware/blockWhiteLabelSessions.js, or list it as reviewed");
  });
});
