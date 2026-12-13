// Super Admin: managing the people who can sign in to a white label company's dashboard.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-test-secret-test-secret-1234";
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const kit = require("./helpers/whiteLabelKit");
const CompanyUser = require("../models/WhiteLabelCompanyUser");
const CompanySession = require("../models/WhiteLabelCompanySession");
const Audit = require("../models/WhiteLabelCompanyAudit");

let env, admin, co, std;
const api = (method, path, body, token = admin) => kit.call(env.base, method, `/api/superadmin/white-label/partners/${co._id}/users${path}`, { token, body });
const capture = async (fn) => { const lines = []; const o = console.log; console.log = (...a) => lines.push(a.join(" ")); try { return { out: await fn(), lines }; } finally { console.log = o; } };

describe("Super Admin: white label company users", () => {
  before(async () => {
    env = await kit.start({ mount: () => {} });
    admin = await kit.makeAdminToken();
    ({ partner: co } = await kit.makePartner({ slug: "wl-users" }));
    ({ partner: std } = await kit.makePartner({ kind: "standard", slug: "std-users" }));
  });
  after(async () => env.stop());

  test("create invites by email, sets no password, and the invite link sets one", async () => {
    const { out, lines } = await capture(() => api("POST", "", { name: "Ann", email: "Ann@Example.com" }));
    assert.equal(out.status, 201);
    assert.equal(out.body.user.email, "ann@example.com");
    assert.equal(out.body.user.status, "invited");
    assert.equal(JSON.stringify(out.body).includes("passwordHash"), false);
    const link = lines.find((l) => l.includes("set-password#token="));
    assert.ok(link);
    const token = decodeURIComponent(link.split("#token=")[1]);
    const stored = await CompanyUser.findOne({ email: "ann@example.com" });
    assert.equal(stored.passwordHash, "");
    assert.notEqual(stored.tokenHash, token); // only the hash is stored
    assert.equal(JSON.stringify(out.body).includes(token), false);
    assert.ok(await Audit.findOne({ event: "user_created", user: stored._id }));
  });

  test("validation: name, email, duplicate, max 10", async () => {
    assert.equal((await api("POST", "", { name: "", email: "a@b.com" })).status, 400);
    assert.equal((await api("POST", "", { name: "X", email: "nope" })).status, 400);
    assert.equal((await api("POST", "", { name: "X", email: { $ne: 1 } })).status, 400);
    assert.equal((await api("POST", "", { name: "Ann 2", email: "ann@example.com" })).status, 409);
    const { partner: other } = await kit.makePartner({ slug: "wl-full" });
    const call = (b) => kit.call(env.base, "POST", `/api/superadmin/white-label/partners/${other._id}/users`, { token: admin, body: b });
    for (let i = 0; i < 10; i++) assert.equal((await capture(() => call({ name: `U${i}`, email: `u${i}@full.example.com` }))).out.status, 201);
    assert.equal((await call({ name: "Eleven", email: "u11@full.example.com" })).status, 400);
  });

  test("a standard company cannot have users: 404 on every route", async () => {
    const p = (path) => `/api/superadmin/white-label/partners/${std._id}/users${path}`;
    assert.equal((await kit.call(env.base, "GET", p(""), { token: admin })).status, 404);
    assert.equal((await kit.call(env.base, "POST", p(""), { token: admin, body: { name: "X", email: "x@std.example.com" } })).status, 404);
    assert.equal(await CompanyUser.countDocuments({ partner: std._id }), 0);
  });

  test("a user of company A cannot be reached through company B's URL", async () => {
    const mine = await CompanyUser.findOne({ email: "ann@example.com" });
    const { partner: b } = await kit.makePartner({ slug: "wl-other" });
    const r = await kit.call(env.base, "PUT", `/api/superadmin/white-label/partners/${b._id}/users/${mine._id}/active`, { token: admin, body: { active: false } });
    assert.equal(r.status, 404);
    assert.equal((await CompanyUser.findById(mine._id)).status, "invited");
  });

  test("resend invite (invited only), reset password (active only), disable revokes sessions, enable restores", async () => {
    const u = await CompanyUser.findOne({ email: "ann@example.com" });
    const before = u.tokenHash;
    assert.equal((await capture(() => api("POST", `/${u._id}/resend-invite`))).out.status, 200);
    assert.notEqual((await CompanyUser.findById(u._id)).tokenHash, before);
    assert.equal((await api("POST", `/${u._id}/reset-password`)).status, 400); // not active yet
    await CompanyUser.updateOne({ _id: u._id }, { $set: { status: "active", passwordHash: "hash" } });
    assert.equal((await api("POST", `/${u._id}/resend-invite`)).status, 400);
    const s = await CompanySession.create({ user: u._id, partner: co._id, refreshHash: "h", expiresAt: new Date(Date.now() + 1e6) });
    assert.equal((await capture(() => api("POST", `/${u._id}/reset-password`))).out.status, 200);
    assert.ok((await CompanySession.findById(s._id)).revokedAt);
    const s2 = await CompanySession.create({ user: u._id, partner: co._id, refreshHash: "h2", expiresAt: new Date(Date.now() + 1e6) });
    assert.equal((await api("PUT", `/${u._id}/active`, { active: false })).body.user.status, "disabled");
    assert.ok((await CompanySession.findById(s2._id)).revokedAt);
    assert.equal((await api("PUT", `/${u._id}/active`, { active: true })).body.user.status, "active");
    assert.equal((await api("PUT", `/${u._id}/active`, { active: "yes" })).status, 400);
  });

  test("disabling the company revokes every session of its users", async () => {
    const { partner: c2 } = await kit.makePartner({ slug: "wl-close" });
    const u = await CompanyUser.create({ partner: c2._id, name: "Z", email: "z@close.example.com", status: "active", passwordHash: "h" });
    const s = await CompanySession.create({ user: u._id, partner: c2._id, refreshHash: "h3", expiresAt: new Date(Date.now() + 1e6) });
    assert.equal((await kit.call(env.base, "PUT", `/api/superadmin/white-label/partners/${c2._id}/active`, { token: admin, body: { active: false } })).status, 200);
    assert.ok((await CompanySession.findById(s._id)).revokedAt);
  });

  test("only a Super Admin can use these routes", async () => {
    assert.equal((await api("GET", "", undefined, "")).status, 401);
    const doctor = await kit.makeAdminToken("doctor").catch(() => null);
    if (doctor) assert.ok([401, 403].includes((await api("GET", "", undefined, doctor)).status));
  });
});
