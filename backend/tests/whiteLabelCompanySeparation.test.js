// Separation matrix: a token of one kind never works for another kind's routes, and the company token never works
// anywhere else. Also: the company router has no route that skips the company sign-in.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-test-secret-test-secret-1234";
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const kit = require("./helpers/whiteLabelKit");
const User = require("../models/User");
const Session = require("../models/Session");
const Partner = require("../models/Partner");
const CompanyUser = require("../models/WhiteLabelCompanyUser");
const { signAccessToken } = require("../middleware/verifyToken");

let env, tokens = {}, companyCookie, wlPartner;

async function roleToken(role, extra = {}) {
  const u = await User.create({ name: role, email: `${role}-${Date.now()}-${Math.random()}@example.com`, password: "x", role, ...extra });
  const s = await Session.create({ userId: String(u._id), role, expiresAt: new Date(Date.now() + 3600e3) });
  return signAccessToken(u, s._id);
}
async function hit(method, url, { bearer, cookies, headers } = {}) {
  const cookie = cookies ? Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") : "";
  const res = await fetch(`${env.base}${url}`, {
    method, headers: { "content-type": "application/json", "x-client": "wl-company", ...(bearer ? { authorization: `Bearer ${bearer}` } : {}), ...(cookie ? { cookie } : {}), ...headers },
    body: method === "GET" ? undefined : "{}",
  });
  return res.status;
}

// Each protected endpoint with the cookie name its own kind of login uses.
const ENDPOINTS = {
  user:    { method: "GET", url: "/api/auth/me", cookie: "userToken" },
  admin:   { method: "GET", url: "/api/auth/admin-me", cookie: "adminToken" },
  partner: { method: "GET", url: "/api/auth/partner-me", cookie: "partnerToken" },
  doctor:  { method: "GET", url: "/api/appointments/doctor", cookie: "doctorToken" },
  company: { method: "GET", url: "/api/white-label-company/v1/auth/me", cookie: "wlc_access" },
  companyCases: { method: "GET", url: "/api/white-label-company/v1/cases", cookie: "wlc_access" },
  wlAdmin: { method: "GET", url: "/api/superadmin/white-label/partners", cookie: "adminToken" },
};
// Which token kind is the right one for which endpoint.
const OWNER = { user: "user", admin: "admin", partner: "partner", doctor: "doctor", company: "company", companyCases: "company", wlAdmin: "admin" };

describe("token separation matrix", () => {
  before(async () => {
    env = await kit.start({ mount: (app) => {
      app.use("/api/auth", require("../routes/auth"));
      app.use("/api/appointments", require("../routes/appointments"));
      app.use("/api/white-label-company", require("../routes/whiteLabelCompany"));
    } });
    process.env.WHITE_LABEL_ENV = "staging";
    const made = await kit.makePartner({ slug: "sep-wl" });
    wlPartner = made.partner;
    const std = await Partner.create({ partnerCode: "STD-SEP", companyName: "Std", slug: "std-sep", status: "active", kind: "standard", createdBy: wlPartner.createdBy });
    tokens.wlPatient = (await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(wlPartner, made.key) } })).body.accessToken;
    tokens.user = await roleToken("user");
    tokens.admin = await roleToken("superadmin");
    tokens.doctor = await roleToken("doctor");
    tokens.partner = await roleToken("partner", { partner: std._id });
    // A real company sign-in gives the company token.
    const cu = await CompanyUser.create({ partner: wlPartner._id, name: "C", email: "c@sep.example.com", passwordHash: await bcrypt.hash("Passw0rd!x", 10), status: "active" });
    const res = await fetch(`${env.base}/api/white-label-company/v1/auth/login`, { method: "POST", headers: { "content-type": "application/json", "x-client": "wl-company" }, body: JSON.stringify({ email: cu.email, password: "Passw0rd!x" }) });
    assert.equal(res.status, 200);
    tokens.company = res.headers.getSetCookie().find((c) => c.startsWith("wlc_access=")).split(";")[0].slice("wlc_access=".length);
  });
  after(async () => env.stop());

  test("the company token works on company routes", async () => {
    assert.equal(await hit("GET", ENDPOINTS.company.url, { cookies: { wlc_access: tokens.company } }), 200);
    assert.equal(await hit("GET", ENDPOINTS.companyCases.url, { cookies: { wlc_access: tokens.company } }), 200);
  });

  for (const [target, ep] of Object.entries(ENDPOINTS)) {
    for (const kind of ["wlPatient", "user", "admin", "doctor", "partner", "company"]) {
      if (OWNER[target] === kind) continue;
      // A white label patient IS a normal user account (its own session), so /api/auth/me is its own route too.
      if (kind === "wlPatient" && target === "user") continue;
      test(`${kind} token is refused by ${target} (${ep.url}), as cookie and as bearer`, async () => {
        const asCookie = await hit(ep.method, ep.url, { cookies: { [ep.cookie]: tokens[kind] } });
        const asBearer = await hit(ep.method, ep.url, { bearer: tokens[kind] });
        // 404 is how the admin routes answer a caller of the wrong kind (they hide themselves).
        for (const status of [asCookie, asBearer]) assert.ok([401, 403, 404].includes(status), `got ${status}`);
      });
    }
  }

  test("a company token placed in every other cookie name is refused everywhere", async () => {
    for (const [target, ep] of Object.entries(ENDPOINTS)) {
      if (OWNER[target] === "company") continue;
      for (const name of ["userToken", "adminToken", "doctorToken", "partnerToken", "employeeAdminToken", "wlc_access"]) {
        const s = await hit(ep.method, ep.url, { cookies: { [name]: tokens.company } });
        assert.ok([401, 403, 404].includes(s), `${target} with cookie ${name}: ${s}`);
      }
    }
  });

  test("an ordinary token signed with the company's own audience/type is still not enough without a session; tampered tokens fail", async () => {
    const forged = jwt.sign({ typ: "wl-company", sid: "000000000000000000000000" }, process.env.JWT_SECRET, { audience: "humancare-wl-company", subject: "000000000000000000000000" });
    assert.equal(await hit("GET", ENDPOINTS.company.url, { cookies: { wlc_access: forged } }), 401); // wrong key
    const none = tokens.company.split(".").slice(0, 2).join(".") + ".";
    assert.equal(await hit("GET", ENDPOINTS.company.url, { cookies: { wlc_access: none } }), 401);
    const flipped = tokens.company.slice(0, -3) + (tokens.company.endsWith("AAA") ? "BBB" : "AAA");
    assert.equal(await hit("GET", ENDPOINTS.company.url, { cookies: { wlc_access: flipped } }), 401);
  });

  test("a company user cannot read another company's data by changing anything in the request", async () => {
    const other = await kit.makePartner({ slug: "sep-other" });
    const PartnerCase = require("../models/PartnerCase");
    const c = await PartnerCase.create({ caseNumber: "SEP-1", partner: other.partner._id, submittedBy: wlPartner.createdBy, serviceType: "teleconsultation", source: "white-label", patient: { name: "Other" } });
    const jar = { wlc_access: tokens.company };
    assert.equal(await hit("GET", `/api/white-label-company/v1/cases/${c._id}`, { cookies: jar }), 404);
    assert.equal(await hit("GET", `/api/white-label-company/v1/cases?partner=${other.partner._id}`, { cookies: jar }), 200); // ignored, not obeyed
    const res = await fetch(`${env.base}/api/white-label-company/v1/cases?partner=${other.partner._id}`, { headers: { cookie: `wlc_access=${tokens.company}`, "x-partner": String(other.partner._id) } });
    assert.equal((await res.json()).total, 0);
  });

  test("the company router has no write routes besides auth, and every other route needs the company sign-in", () => {
    const src = fs.readFileSync(path.join(__dirname, "../routes/whiteLabelCompany.js"), "utf8");
    const routes = [...src.matchAll(/router\.(get|post|put|patch|delete)\("([^"]+)"([^\n]*)/g)];
    assert.ok(routes.length >= 8);
    const publicOk = new Set(["POST /v1/auth/login", "POST /v1/auth/refresh", "POST /v1/auth/logout", "POST /v1/auth/set-password", "POST /v1/auth/forgot"]);
    for (const [, method, url, rest] of routes) {
      const key = `${method.toUpperCase()} ${url}`;
      if (publicOk.has(key)) continue;
      assert.equal(method, "get", `${key} must be read only`);
      assert.match(rest, /requireCompanyUser/, `${key} must require the company sign-in`);
    }
  });

  test("no company router route is reachable with the PUT/DELETE/PATCH verbs", async () => {
    for (const m of ["PUT", "PATCH", "DELETE"]) {
      for (const url of ["/v1/cases", "/v1/cases/abc", "/v1/summary", "/v1/auth/me"]) {
        const s = await hit(m, `/api/white-label-company${url}`, { cookies: { wlc_access: tokens.company } });
        assert.ok(s === 404 || s === 405, `${m} ${url}: ${s}`);
      }
    }
  });
});
