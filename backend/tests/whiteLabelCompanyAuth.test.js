// Company login: sign-in, cookies, refresh rotation, one-time tokens, lockout, closed companies.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-test-secret-test-secret-1234";

const Partner = require("../models/Partner");
const CompanyUser = require("../models/WhiteLabelCompanyUser");
const CompanySession = require("../models/WhiteLabelCompanySession");
const Audit = require("../models/WhiteLabelCompanyAudit");
const { issueOneTimeToken } = require("../services/whiteLabelCompany/tokenService");

const PASSWORD = "Passw0rd!x";
const NEW_PASSWORD = "Another#Pass9";
const H = { "content-type": "application/json", "x-client": "wl-company" };
let mongod, server, base, n = 0;

async function call(method, path, { body, jar, headers } = {}) {
  const cookie = jar ? Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ") : "";
  const res = await fetch(`${base}/api/white-label-company${path}`, {
    method, headers: { ...H, ...(cookie ? { cookie } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty */ }
  return { status: res.status, body: json, setCookie: res.headers.getSetCookie(), headers: res.headers };
}
function absorb(jar, r) {
  for (const line of r.setCookie) {
    const [pair] = line.split(";"); const i = pair.indexOf("=");
    const k = pair.slice(0, i), v = pair.slice(i + 1);
    if (/expires=Thu, 01 Jan 1970/i.test(line) || v === "") delete jar[k]; else jar[k] = v;
  }
}
const makeCompany = (extra = {}) => { n += 1; return Partner.create({ partnerCode: `WLC-${n}`, companyName: `Co ${n}`, slug: `wlc-${n}`, status: "active", kind: "white-label", createdBy: new mongoose.Types.ObjectId(), ...extra }); };
const makeUser = async (partner, extra = {}) => { n += 1; return CompanyUser.create({ partner: partner._id, name: "Pat", email: `pat${n}@example.com`, passwordHash: await bcrypt.hash(PASSWORD, 10), status: "active", ...extra }); };
const signIn = async (u) => { const jar = {}; const r = await call("POST", "/v1/auth/login", { body: { email: u.email, password: PASSWORD } }); absorb(jar, r); return { r, jar }; };

describe("white label company login", () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/api/white-label-company", require("../routes/whiteLabelCompany"));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => { server.close(); await mongoose.disconnect(); await mongod.stop(); });

  test("sign in, me, logout; cookies are HttpOnly with the right paths and are cleared on logout", async () => {
    const u = await makeUser(await makeCompany());
    const { r, jar } = await signIn(u);
    assert.equal(r.status, 200);
    assert.equal(r.body.user.email, u.email);
    assert.equal(JSON.stringify(r.body).includes("passwordHash"), false);
    assert.match(r.body.user.company.brand.main, /^#[0-9a-f]{6}$/i);
    assert.deepEqual(Object.keys(r.body.user.company).sort(), ["brand", "name"]);
    const access = r.setCookie.find((c) => c.startsWith("wlc_access="));
    const refresh = r.setCookie.find((c) => c.startsWith("wlc_refresh="));
    for (const c of [access, refresh]) { assert.match(c, /HttpOnly/i); assert.match(c, /SameSite=Lax/i); }
    assert.match(refresh, /Path=\/api\/white-label-company\/v1\/auth/);
    assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    const me = await call("GET", "/v1/auth/me", { jar });
    assert.equal(me.status, 200);
    const out = await call("POST", "/v1/auth/logout", { jar });
    assert.equal(out.status, 200);
    for (const name of ["wlc_access", "wlc_refresh"]) {
      const c = out.setCookie.find((x) => x.startsWith(`${name}=`));
      assert.ok(c && /Expires=Thu, 01 Jan 1970/i.test(c), `${name} cleared`);
    }
    assert.equal((await call("GET", "/v1/auth/me", { jar })).status, 401); // old access cookie: session is revoked
  });

  test("in production the cookies are Secure and SameSite=None", async () => {
    const saved = { n: process.env.NODE_ENV, k: process.env.WL_COMPANY_JWT_SECRET };
    process.env.NODE_ENV = "production"; process.env.WL_COMPANY_JWT_SECRET = "p".repeat(48);
    try {
      const u = await makeUser(await makeCompany());
      const { r, jar } = await signIn(u);
      assert.equal(r.status, 200);
      for (const c of r.setCookie) { assert.match(c, /Secure/i); assert.match(c, /SameSite=None/i); assert.match(c, /HttpOnly/i); }
      const out = await call("POST", "/v1/auth/logout", { jar });
      for (const c of out.setCookie) { assert.match(c, /Secure/i); assert.match(c, /Expires=Thu, 01 Jan 1970/i); }
    } finally {
      process.env.NODE_ENV = saved.n; if (saved.k === undefined) delete process.env.WL_COMPANY_JWT_SECRET; else process.env.WL_COMPANY_JWT_SECRET = saved.k;
    }
  });

  test("wrong password, unknown email, disabled user, invited user, closed company: same answer", async () => {
    const co = await makeCompany();
    const good = await makeUser(co);
    const messages = new Set();
    const tries = [
      { email: good.email, password: "wrong-Pass1!" },
      { email: "nobody@example.com", password: PASSWORD },
      { email: (await makeUser(co, { status: "disabled" })).email, password: PASSWORD },
      { email: (await makeUser(co, { status: "invited", passwordHash: "" })).email, password: PASSWORD },
      { email: (await makeUser(await makeCompany({ status: "inactive" }))).email, password: PASSWORD },
      { email: (await makeUser(await makeCompany({ kind: "standard" }))).email, password: PASSWORD },
    ];
    for (const body of tries) { const r = await call("POST", "/v1/auth/login", { body }); assert.equal(r.status, 401); assert.equal(r.setCookie.length, 0); messages.add(r.body.message); }
    assert.equal(messages.size, 1);
  });

  test("five wrong passwords lock the account, even for the right password", async () => {
    const u = await makeUser(await makeCompany());
    for (let i = 0; i < 5; i++) await call("POST", "/v1/auth/login", { body: { email: u.email, password: "wrong-Pass1!" } });
    assert.equal((await call("POST", "/v1/auth/login", { body: { email: u.email, password: PASSWORD } })).status, 401);
    const fresh = await CompanyUser.findById(u._id);
    assert.ok(fresh.lockedUntil > new Date());
    assert.ok(await Audit.findOne({ event: "account_locked", user: u._id }));
  });

  test("writes need the X-Client header and a JSON body", async () => {
    const u = await makeUser(await makeCompany());
    const noHeader = await call("POST", "/v1/auth/login", { body: { email: u.email, password: PASSWORD }, headers: { "x-client": "" } });
    assert.equal(noHeader.status, 403);
    const form = await call("POST", "/v1/auth/login", { headers: { "content-type": "text/plain" } });
    assert.equal(form.status, 403);
  });

  test("refresh rotates the token; an old token used later revokes the session", async () => {
    const u = await makeUser(await makeCompany());
    const { jar } = await signIn(u);
    const oldRefresh = jar.wlc_refresh;
    const r1 = await call("POST", "/v1/auth/refresh", { jar }); absorb(jar, r1);
    assert.equal(r1.status, 200);
    assert.notEqual(jar.wlc_refresh, oldRefresh);
    const sess = await CompanySession.findOne({ user: u._id });
    await CompanySession.updateOne({ _id: sess._id }, { $set: { rotatedAt: new Date(Date.now() - 60 * 1000) } });
    const replay = await call("POST", "/v1/auth/refresh", { jar: { wlc_refresh: oldRefresh } });
    assert.equal(replay.status, 401);
    assert.ok((await CompanySession.findById(sess._id)).revokedAt);
    assert.equal((await call("POST", "/v1/auth/refresh", { jar })).status, 401); // the new token is dead too
    assert.ok(await Audit.findOne({ event: "refresh_reuse", user: u._id }));
  });

  test("refresh without a cookie, or for a user who was disabled, fails", async () => {
    assert.equal((await call("POST", "/v1/auth/refresh")).status, 401);
    const u = await makeUser(await makeCompany());
    const { jar } = await signIn(u);
    await CompanyUser.updateOne({ _id: u._id }, { $set: { status: "disabled" } });
    assert.equal((await call("GET", "/v1/auth/me", { jar })).status, 401);
    assert.equal((await call("POST", "/v1/auth/refresh", { jar })).status, 401);
  });

  test("a company that is closed after sign-in stops working at once", async () => {
    const co = await makeCompany();
    const { jar } = await signIn(await makeUser(co));
    await Partner.updateOne({ _id: co._id }, { $set: { status: "inactive" } });
    assert.equal((await call("GET", "/v1/auth/me", { jar })).status, 401);
  });

  test("set-password: token works once, expires, weak and reused passwords are refused, sessions are revoked", async () => {
    const co = await makeCompany();
    const u = await makeUser(co, { status: "invited", passwordHash: "" });
    const token = issueOneTimeToken(u, "invite"); await u.save();
    assert.equal((await call("POST", "/v1/auth/set-password", { body: { token, password: "weak" } })).status, 400);
    const ok = await call("POST", "/v1/auth/set-password", { body: { token, password: NEW_PASSWORD } });
    assert.equal(ok.status, 200);
    assert.equal((await call("POST", "/v1/auth/set-password", { body: { token, password: NEW_PASSWORD + "z" } })).status, 400); // used
    const fresh = await CompanyUser.findById(u._id);
    assert.equal(fresh.status, "active"); assert.equal(fresh.tokenHash, undefined);
    assert.equal((await call("POST", "/v1/auth/login", { body: { email: u.email, password: NEW_PASSWORD } })).status, 200);
    // reset: cannot reuse the current password; an expired token is refused
    const t2 = issueOneTimeToken(fresh, "reset"); await fresh.save();
    assert.equal((await call("POST", "/v1/auth/set-password", { body: { token: t2, password: NEW_PASSWORD } })).status, 400);
    await CompanyUser.updateOne({ _id: u._id }, { $set: { tokenExpiresAt: new Date(Date.now() - 1000) } });
    assert.equal((await call("POST", "/v1/auth/set-password", { body: { token: t2, password: "Third#Pass77" } })).status, 400);
    assert.equal((await call("POST", "/v1/auth/set-password", { body: { token: "x".repeat(43), password: "Third#Pass77" } })).status, 400);
  });

  test("setting a password signs out every other session of that user", async () => {
    const u = await makeUser(await makeCompany());
    const { jar } = await signIn(u);
    const fresh = await CompanyUser.findById(u._id);
    const token = issueOneTimeToken(fresh, "reset"); await fresh.save();
    assert.equal((await call("POST", "/v1/auth/set-password", { body: { token, password: NEW_PASSWORD } })).status, 200);
    assert.equal((await call("GET", "/v1/auth/me", { jar })).status, 401);
  });

  test("forgot always answers 202; only a real active user gets a link (dev console only, never in production)", async () => {
    const u = await makeUser(await makeCompany());
    const lines = []; const orig = console.log; console.log = (...a) => { lines.push(a.join(" ")); };
    try {
      const real = await call("POST", "/v1/auth/forgot", { body: { email: u.email } });
      const fake = await call("POST", "/v1/auth/forgot", { body: { email: "ghost@example.com" } });
      assert.equal(real.status, 202); assert.equal(fake.status, 202);
      assert.deepEqual(real.body, fake.body);
    } finally { console.log = orig; }
    const link = lines.find((l) => l.includes("set-password#token="));
    assert.ok(link && link.includes(u.email));
    assert.equal(lines.filter((l) => l.includes("ghost@")).length, 0);
    assert.ok((await CompanyUser.findById(u._id)).tokenHash);

    const saved = { n: process.env.NODE_ENV, k: process.env.WL_COMPANY_JWT_SECRET };
    process.env.NODE_ENV = "production"; process.env.WL_COMPANY_JWT_SECRET = "p".repeat(48);
    const lines2 = []; console.log = (...a) => { lines2.push(a.join(" ")); }; const origErr = console.error; console.error = () => {};
    try {
      const u2 = await makeUser(await makeCompany());
      assert.equal((await call("POST", "/v1/auth/forgot", { body: { email: u2.email } })).status, 202);
      assert.equal(lines2.some((l) => l.includes("token=")), false);
    } finally {
      console.log = orig; console.error = origErr;
      process.env.NODE_ENV = saved.n; if (saved.k === undefined) delete process.env.WL_COMPANY_JWT_SECRET; else process.env.WL_COMPANY_JWT_SECRET = saved.k;
    }
  });

  test("audit rows hold ids and event names only", async () => {
    const u = await makeUser(await makeCompany());
    await signIn(u);
    const row = await Audit.findOne({ event: "login_ok", user: u._id }).lean();
    assert.ok(row.expiresAt > new Date(Date.now() + 360 * 24 * 3600 * 1000));
    assert.equal(JSON.stringify(row).includes(PASSWORD), false);
    assert.equal(JSON.stringify(row).includes(u.email), false);
  });
});
