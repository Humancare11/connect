const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const kit = require("./helpers/whiteLabelKit");
const User = require("../models/User");
const Partner = require("../models/Partner");
const Session = require("../models/Session");
const WhiteLabelSession = require("../models/WhiteLabelSession");
const WhiteLabelTokenUse = require("../models/WhiteLabelTokenUse");
const { assertEligible, clearEligibilityCache } = require("../services/whiteLabel/eligibilityService");
const { getConfig } = require("../services/whiteLabel/partnerConfig");
const { internalEmail } = require("../services/whiteLabel/sessionService");
const { isPublicAddress } = require("../services/whiteLabel/safeHttp");

let env;
before(async () => { env = await kit.start(); });
after(async () => { await env.stop(); });
beforeEach(() => { process.env.WHITE_LABEL_ENV = "staging"; });

const open = (partner, key, over, opts) =>
  kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key, over, opts) } });

describe("POST /api/white-label/session", () => {
  test("signs the customer in: tokens in the body, no cookie, partner-owned account", async () => {
    const { partner, key } = await kit.makePartner();
    const res = await open(partner, key);
    assert.equal(res.status, 200);
    assert.ok(res.body.accessToken && res.body.refreshToken);
    assert.equal(res.headers.get("set-cookie"), null);
    assert.equal(res.body.user.name, "Asha Verma");
    assert.equal(res.body.user.email, "asha@example.com");
    assert.equal(res.body.policy.number, "POL-12345");
    assert.deepEqual(res.body.readOnlyFields.sort(), ["city", "country", "dob", "email", "gender", "name", "phone"]);
    assert.equal(res.body.partner.slug, partner.slug);

    const user = await User.findById(res.body.user.id);
    assert.equal(user.role, "user");
    assert.equal(String(user.partner), String(partner._id));
    assert.equal(user.externalId, "cust-1001");
    assert.equal(user.email, `cust-1001.${partner.slug}@wl.humancareconnect.invalid`);
    assert.equal(user.contactEmail, "asha@example.com");
    assert.equal(user.password, "");
    assert.equal(user.registrationSubType, "white-label");
    assert.ok(user.patientId, "a normal patient id is assigned");
  });

  test("the response never contains keys, webhook or other partner secrets", async () => {
    const { partner, key } = await kit.makePartner({ whiteLabel: { allowedOrigins: ["https://p.example.com"], invoice: { taxId: "SECRET-TAX" } } });
    const text = JSON.stringify((await open(partner, key)).body);
    for (const leak of ["publicKey", "allowedOrigins", "SECRET-TAX", "webhook", "BEGIN PUBLIC KEY", "keys"]) assert.ok(!text.includes(leak), leak);
  });

  test("a token works once: the second use is token_reused", async () => {
    const { partner, key } = await kit.makePartner();
    const token = kit.signPartnerToken(partner, key);
    const first = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token } });
    const second = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token } });
    assert.equal(first.status, 200);
    assert.equal(second.status, 401);
    assert.equal(second.body.code, "token_reused");
    assert.equal(await WhiteLabelTokenUse.countDocuments({ partner: partner._id }), 1);
  });

  test("two simultaneous uses of one token: exactly one wins", async () => {
    const { partner, key } = await kit.makePartner();
    const token = kit.signPartnerToken(partner, key);
    const results = await Promise.all([1, 2, 3].map(() => kit.call(env.base, "POST", "/api/white-label/session", { body: { token } })));
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 401, 401]);
  });

  test("the same customer again gets the same account, updated from the token", async () => {
    const { partner, key } = await kit.makePartner();
    const a = await open(partner, key);
    const b = await open(partner, key, { name: "Asha V. Verma", city: "Pune" });
    assert.equal(a.body.user.id, b.body.user.id);
    assert.equal(await User.countDocuments({ partner: partner._id, externalId: "cust-1001" }), 1);
    const user = await User.findById(b.body.user.id);
    assert.equal(user.name, "Asha V. Verma");
    assert.equal(user.city, "Mumbai", "where the customer is now is not overwritten");
  });

  test("an email that belongs to a normal account is never linked to it and never refused", async () => {
    const normal = await User.create({ name: "Real Patient", email: "asha@example.com", password: "hashed", role: "user" });
    const { partner, key } = await kit.makePartner();
    const res = await open(partner, key);
    assert.equal(res.status, 200);
    assert.notEqual(res.body.user.id, String(normal._id));
    assert.equal((await User.findById(normal._id)).contactEmail, "");
  });

  test("the same customer id at two partners gives two separate accounts", async () => {
    const a = await kit.makePartner();
    const b = await kit.makePartner();
    const ra = await open(a.partner, a.key);
    const rb = await open(b.partner, b.key);
    assert.notEqual(ra.body.user.id, rb.body.user.id);
  });

  test("ids that differ only in case get different accounts", async () => {
    assert.notEqual(internalEmail("Abc", "p"), internalEmail("abc", "p"));
    const { partner, key } = await kit.makePartner();
    const a = await open(partner, key, { sub: "Abc" });
    const b = await open(partner, key, { sub: "abc" });
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.notEqual(a.body.user.id, b.body.user.id);
  });

  test("an inactive policy is refused and the token is not used up", async () => {
    const { partner, key } = await kit.makePartner();
    const token = kit.signPartnerToken(partner, key, { policy: { number: "P", status: "cancelled" } });
    const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token } });
    assert.equal(res.status, 403);
    assert.equal(res.body.code, "policy_inactive");
    assert.equal(await User.countDocuments({ partner: partner._id }), 0);
  });

  test("a disabled customer account is refused", async () => {
    const { partner, key } = await kit.makePartner();
    const first = await open(partner, key);
    await User.updateOne({ _id: first.body.user.id }, { accountDisabled: true });
    const again = await open(partner, key);
    assert.equal(again.status, 403);
    assert.equal(again.body.code, "account_disabled");
  });

  test("bad input is a clean 4xx, never a 500", async () => {
    for (const body of [undefined, {}, { token: 5 }, { token: "x.y.z" }, { token: ["a"] }]) {
      const res = await kit.call(env.base, "POST", "/api/white-label/session", { body });
      assert.ok(res.status >= 400 && res.status < 500, JSON.stringify(body));
      assert.ok(res.body.code);
    }
  });

  test("the error never echoes the token", async () => {
    const { partner, key } = await kit.makePartner();
    const token = kit.signPartnerToken(partner, key, {}, { kid: "k-nope" });
    const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token } });
    assert.ok(!JSON.stringify(res.body).includes(token.slice(0, 30)));
  });
});

describe("session tokens", () => {
  const start = async (over) => {
    const { partner, key } = await kit.makePartner(over);
    const res = await open(partner, key);
    return { partnerDoc: partner, key, ...res.body };
  };

  test("the access token opens /me and the session carries the partner", async () => {
    const s = await start();
    const me = await kit.call(env.base, "GET", "/api/white-label/me", { token: s.accessToken });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.id, s.user.id);
    assert.equal(me.body.partner.slug, s.partner.slug);
    assert.ok(me.body.readOnlyFields.includes("email"));
  });

  test("no token, a bad token and a normal patient are refused on /me", async () => {
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me")).status, 401);
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me", { token: "junk" })).status, 401);
    const normal = await User.create({ name: "N", email: `n${Date.now()}@example.com`, password: "x", role: "user" });
    const session = await Session.create({ userId: String(normal._id), role: "user", expiresAt: new Date(Date.now() + 3600e3) });
    const { signAccessToken } = require("../middleware/verifyToken");
    const res = await kit.call(env.base, "GET", "/api/white-label/me", { token: signAccessToken(normal, session._id) });
    assert.equal(res.status, 403);
    assert.equal(res.body.code, "not_white_label");
  });

  test("a white label account's token without the white label claim is refused (Phase 6)", async () => {
    const s = await start();
    const user = await User.findById(s.user.id);
    const session = await Session.create({ userId: String(user._id), role: "user", expiresAt: new Date(Date.now() + 3600e3) });
    const { signAccessToken } = require("../middleware/verifyToken");
    const res = await kit.call(env.base, "GET", "/api/white-label/me", { token: signAccessToken(user, session._id) });
    assert.equal(res.status, 403);
    assert.equal(res.body.code, "not_white_label");
  });

  test("refresh rotates: a new pair works, the old refresh token does not", async () => {
    const s = await start();
    const r1 = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } });
    assert.equal(r1.status, 200);
    assert.notEqual(r1.body.refreshToken, s.refreshToken);
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me", { token: r1.body.accessToken })).status, 200);
    assert.equal(r1.headers.get("set-cookie"), null);
    const r2 = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: r1.body.refreshToken } });
    assert.equal(r2.status, 200);
  });

  test("an old refresh token straight after rotation is a harmless 409", async () => {
    const s = await start();
    await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } });
    const retry = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } });
    assert.equal(retry.status, 409);
    assert.equal(retry.body.code, "refresh_in_progress");
    const still = await WhiteLabelSession.findOne({ user: s.user.id });
    assert.ok(still, "session was not revoked");
  });

  test("an old refresh token later means it was copied: the whole session is revoked", async () => {
    const s = await start();
    const r1 = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } });
    await WhiteLabelSession.updateOne({ user: s.user.id }, { rotatedAt: new Date(Date.now() - 60_000) });
    const replay = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } });
    assert.equal(replay.status, 401);
    assert.equal(replay.body.code, "refresh_invalid");
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me", { token: r1.body.accessToken })).status, 401, "the access token died with the session");
    assert.equal((await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: r1.body.refreshToken } })).status, 401);
  });

  test("refresh does not extend the 8 hour session", async () => {
    const s = await start();
    const before = (await WhiteLabelSession.findOne({ user: s.user.id })).expiresAt.getTime();
    await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } });
    assert.equal((await WhiteLabelSession.findOne({ user: s.user.id })).expiresAt.getTime(), before);
  });

  test("garbage refresh tokens are 401, not 500", async () => {
    for (const refreshToken of [undefined, "", "short", 5, "x".repeat(500), { $ne: "" }]) {
      const res = await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken } });
      assert.equal(res.status, 401, JSON.stringify(refreshToken));
    }
  });

  test("logout ends the session and is idempotent", async () => {
    const s = await start();
    assert.equal((await kit.call(env.base, "POST", "/api/white-label/session/logout", { body: { refreshToken: s.refreshToken } })).status, 200);
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me", { token: s.accessToken })).status, 401);
    assert.equal((await kit.call(env.base, "POST", "/api/white-label/session/logout", { body: { refreshToken: s.refreshToken } })).status, 200);
    assert.equal((await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } })).status, 401);
  });

  test("switching the partner off ends /me and refresh at once", async () => {
    const s = await start();
    await Partner.updateOne({ _id: s.partnerDoc._id }, { "whiteLabel.enabled": false });
    const me = await kit.call(env.base, "GET", "/api/white-label/me", { token: s.accessToken });
    assert.equal(me.status, 403);
    assert.equal(me.body.code, "partner_disabled");
    assert.equal((await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } })).status, 401);
  });

  test("a disabled user's refresh is refused", async () => {
    const s = await start();
    await User.updateOne({ _id: s.user.id }, { accountDisabled: true });
    assert.equal((await kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken: s.refreshToken } })).status, 401);
  });

  test("the refresh token is stored only as a hash", async () => {
    const s = await start();
    const record = await WhiteLabelSession.findOne({ user: s.user.id }).lean();
    assert.ok(!JSON.stringify(record).includes(s.refreshToken));
    assert.equal(record.refreshHash.length, 64);
  });
});

describe("GET /api/white-label/partners/:slug/public", () => {
  test("shows branding only, and 404s for unknown, disabled or odd slugs", async () => {
    const { partner } = await kit.makePartner({ whiteLabel: { theme: { primary: "#112233" } } });
    const ok = await kit.call(env.base, "GET", `/api/white-label/partners/${partner.slug}/public`);
    assert.equal(ok.status, 200);
    assert.deepEqual(Object.keys(ok.body).sort(), ["brand", "logoKey", "name", "primaryColor", "services", "slug", "specialties"]);
    assert.equal(ok.body.primaryColor, "#112233");
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/partners/nope/public")).status, 404);
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/partners/..%2F..%2Fx/public")).status, 404);
    const off = await kit.makePartner({ enabled: false });
    assert.equal((await kit.call(env.base, "GET", `/api/white-label/partners/${off.partner.slug}/public`)).status, 404);
  });
});

describe("policy check by the partner's server (verifyUrl mode)", () => {
  const mk = async () => {
    const { partner } = await kit.makePartner({
      whiteLabel: { eligibility: { mode: "verifyUrl", verifyUrl: "https://partner.example.com/verify" } },
    });
    return { partner, config: getConfig(partner), claims: { externalId: "c1", policy: { number: "P1", status: "", validFrom: "", validTo: "" } } };
  };
  const reply = (status, body) => async () => ({ status, body: JSON.stringify(body) });
  beforeEach(() => clearEligibilityCache());

  test("active passes, inactive is refused", async () => {
    const ctx = await mk();
    await assertEligible(ctx, { post: reply(200, { active: true }) });
    clearEligibilityCache();
    await assert.rejects(assertEligible(ctx, { post: reply(200, { active: false }) }), { code: "policy_inactive" });
  });

  test("timeout, error status, bad JSON and a wrong shape all fail closed", async () => {
    const ctx = await mk();
    const fails = [async () => { throw new Error("timeout"); }, reply(500, { active: true }), async () => ({ status: 200, body: "<html>" }), reply(200, { ok: true }), reply(200, { active: "yes" })];
    for (const post of fails) await assert.rejects(assertEligible(ctx, { post }), { code: "policy_unverified" });
  });

  test("a success is cached for 10 minutes, a failure is not", async () => {
    const ctx = await mk();
    let calls = 0;
    const post = async () => { calls += 1; return { status: 200, body: '{"active":true}' }; };
    const t0 = Date.now();
    await assertEligible(ctx, { post, now: t0 });
    await assertEligible(ctx, { post, now: t0 + 9 * 60_000 });
    assert.equal(calls, 1);
    await assertEligible(ctx, { post, now: t0 + 11 * 60_000 });
    assert.equal(calls, 2);
    clearEligibilityCache();
    let failCalls = 0;
    const bad = async () => { failCalls += 1; throw new Error("network_error"); };
    await assert.rejects(assertEligible(ctx, { post: bad }));
    await assert.rejects(assertEligible(ctx, { post: bad }));
    assert.equal(failCalls, 2);
  });

  test("a missing policy number is refused without calling the partner", async () => {
    const ctx = await mk();
    ctx.claims.policy.number = "";
    let called = false;
    await assert.rejects(assertEligible(ctx, { post: async () => { called = true; } }), { code: "policy_inactive" });
    assert.equal(called, false);
  });

  test("the outbound address check blocks private and loopback targets", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "192.168.0.5", "172.20.0.1", "169.254.169.254", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "100.64.0.1"]) {
      assert.equal(isPublicAddress(ip), false, ip);
    }
    for (const ip of ["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"]) assert.equal(isPublicAddress(ip), true, ip);
    assert.equal(isPublicAddress("not-an-ip"), false);
  });

  test("NAT64 (64:ff9b::/96) and every spelling of a mapped private IPv4 are blocked", () => {
    for (const ip of [
      "64:ff9b::7f00:1", "64:ff9b::127.0.0.1", "64:ff9b::a00:1", "64:ff9b::10.0.0.1", "64:ff9b::c0a8:1", "64:ff9b::a9fe:a9fe",
      "64:ff9b::808:808", // even a public IPv4 behind NAT64: the whole /96 is refused
      "64:ff9b:0:0:0:0:7f00:1", "64:FF9B::7F00:1", "64:ff9b:1::1",
      "::ffff:7f00:1", "::ffff:a00:1", "0:0:0:0:0:ffff:7f00:1", "::127.0.0.1", "::10.0.0.1",
    ]) assert.equal(isPublicAddress(ip), false, ip);
    for (const ip of ["::ffff:808:808", "::ffff:8.8.8.8", "2001:4860:4860::8888"]) assert.equal(isPublicAddress(ip), true, ip);
    assert.equal(isPublicAddress("64:ff9a::1"), true, "just outside the range");
  });
});

describe("rate limits", () => {
  test("the session endpoint answers 429 after too many attempts from one address", async () => {
    const ip = "203.0.113.77";
    let last;
    for (let i = 0; i < 31; i += 1) last = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: "x" }, ip });
    assert.equal(last.status, 429);
    const other = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: "x" }, ip: "203.0.113.78" });
    assert.equal(other.status, 401, "another address is not affected");
  });
});

describe("the policy is checked again when a session refreshes", () => {
  const { refreshSession } = require("../services/whiteLabel/sessionService");
  // Signs in under "trust the token", then (optionally) switches the partner to verifyUrl, as if it changed while the customer was inside.
  const startSession = async ({ verifyUrl = false } = {}) => {
    const { partner, key } = await kit.makePartner();
    const res = await open(partner, key);
    if (verifyUrl) {
      await Partner.updateOne({ _id: partner._id }, { "whiteLabel.eligibility": { mode: "verifyUrl", verifyUrl: "https://partner.example.com/verify", timeoutMs: 3000, cacheSeconds: 600 } });
    }
    return { partnerDoc: partner, ...res.body };
  };
  const refresh = (refreshToken) => kit.call(env.base, "POST", "/api/white-label/session/refresh", { body: { refreshToken } });

  test("a policy whose end date has passed ends the session at the next refresh", async () => {
    const s = await startSession();
    await User.updateOne({ _id: s.user.id }, { "whiteLabel.policyValidTo": "2020-01-01" });
    const res = await refresh(s.refreshToken);
    assert.equal(res.status, 403);
    assert.equal(res.body.code, "policy_inactive");
    assert.equal(await WhiteLabelSession.countDocuments({ user: s.user.id }), 0);
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/me", { token: s.accessToken })).status, 401, "the access token died with the session");
    assert.equal((await refresh(s.refreshToken)).status, 401);
  });

  test("today is still inside the policy; a future end date is fine", async () => {
    const s = await startSession();
    await User.updateOne({ _id: s.user.id }, { "whiteLabel.policyValidTo": new Date().toISOString().slice(0, 10) });
    assert.equal((await refresh(s.refreshToken)).status, 200);
  });

  test("verifyUrl partner: a cached answer is used; once expired and the partner says inactive the session ends", async () => {
    const s = await startSession({ verifyUrl: true });
    const user = await User.findById(s.user.id);
    const record = await WhiteLabelSession.findOne({ user: user._id });
    // Seed: a good answer (cached for 10 minutes) so the session could start; then ask again after the cache expired.
    clearEligibilityCache();
    let asked = 0;
    const post = (answer) => async () => { asked += 1; return { status: 200, body: JSON.stringify(answer) }; };
    const t0 = Date.now();

    const first = await refreshSession(s.refreshToken, { now: t0, post: post({ active: true }) });
    assert.equal(asked, 1);
    const second = await refreshSession(first.tokens.refreshToken, { now: t0 + 5 * 60_000, post: post({ active: false }) });
    assert.equal(asked, 1, "within 10 minutes the cached answer is used, the partner is not asked");
    await assert.rejects(refreshSession(second.tokens.refreshToken, { now: t0 + 11 * 60_000, post: post({ active: false }) }), { code: "policy_inactive" });
    assert.equal(asked, 2);
    assert.equal(await WhiteLabelSession.countDocuments({ _id: record._id }), 0, "session removed");
  });

  test("verifyUrl partner down: 503, the session and its refresh token are kept", async () => {
    const s = await startSession({ verifyUrl: true });
    clearEligibilityCache();
    const down = async () => { throw new Error("timeout"); };
    await assert.rejects(refreshSession(s.refreshToken, { post: down }), { code: "policy_unverified" });
    // Nothing was rotated or revoked: the same refresh token still works once the partner is back.
    const back = await refreshSession(s.refreshToken, { post: async () => ({ status: 200, body: '{"active":true}' }) });
    assert.ok(back.tokens.accessToken);
  });
});

describe("GET /api/white-label/appointments/upcoming", () => {
  const Appointment = require("../models/Appointment");
  const Doctor = require("../models/Doctor");
  const make = (patientId, over = {}) =>
    Appointment.create({ patientId, date: "2026-12-20", time: "10:00 AM", specialty: "Dermatology", condition: "Rash", problem: "itchy", status: "pending", paymentAmount: 999, ...over });

  test("lists only this customer's open requests, as safe cards", async () => {
    const a = await kit.makePartner();
    const b = await kit.makePartner();
    const ua = (await open(a.partner, a.key)).body;
    const ub = (await open(b.partner, b.key)).body;
    await make(ua.user.id);
    await make(ua.user.id, { status: "completed" });
    await make(ub.user.id, { specialty: "OTHER PARTNER" });

    const res = await kit.call(env.base, "GET", "/api/white-label/appointments/upcoming", { token: ua.accessToken });
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    const card = res.body.items[0];
    assert.deepEqual(Object.keys(card).sort(), ["asap", "bookedAt", "consultationType", "date", "doctorName", "id", "locationCity", "locationCountry", "locationState", "problem", "reason", "specialty", "stage", "startsAt", "step", "time", "timezone", "visit"]);
    assert.equal(card.stage, "pending");
    assert.equal(card.step, 0);
    assert.equal(card.doctorName, "");
    assert.ok(!JSON.stringify(res.body).includes("OTHER PARTNER"));
    assert.ok(!/paymentAmount|patientId|doctorId|source/.test(JSON.stringify(res.body)));
  });

  test("an assigned doctor moves the tracker; a confirm shows as confirmed", async () => {
    const { partner, key } = await kit.makePartner();
    const s = (await open(partner, key)).body;
    const doctor = await Doctor.create({ name: "Dr. Test", email: `dr${Date.now()}@example.com`, password: "x" });
    await make(s.user.id, { status: "assigned", doctorId: doctor._id });
    await make(s.user.id, { status: "confirmed", doctorId: doctor._id, date: "2026-12-21" });
    const items = (await kit.call(env.base, "GET", "/api/white-label/appointments/upcoming", { token: s.accessToken })).body.items;
    const assigned = items.find((i) => i.stage === "pending");
    assert.equal(assigned.step, 1);
    assert.equal(assigned.doctorName, "Dr. Test");
    assert.equal(items.find((i) => i.stage === "confirmed").step, 2);
  });

  test("needs a white label session", async () => {
    assert.equal((await kit.call(env.base, "GET", "/api/white-label/appointments/upcoming")).status, 401);
  });
});
