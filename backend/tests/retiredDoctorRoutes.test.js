// /api/auth/doctor-register and /api/auth/doctor-login are retired: they answer 410 and log one line without the body.
// Every current way in stays as it was: doctor signup and login (/api/doctor/*), Google doctor login, patient and admin login.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const Doctor = require("../models/Doctor");
const User = require("../models/User");

const MESSAGE = "This sign-in method is no longer available. Please use the Humancare Connect doctor login.";

describe("retired doctor routes", () => {
  const app = createDoctorApp();
  const { call, PASSWORD } = app;
  before(app.start);
  after(app.stop);

  const withLog = async (fn) => {
    const lines = [];
    const warn = console.warn;
    console.warn = (...args) => lines.push(args.join(" "));
    try { return { result: await fn(), lines }; } finally { console.warn = warn; }
  };

  test("both old paths answer 410 with the message, whatever is sent", async () => {
    for (const path of ["/api/auth/doctor-register", "/api/auth/doctor-login"]) {
      for (const body of [undefined, {}, { email: "x@example.com", password: PASSWORD }, { email: { $regex: "^a" }, password: { $ne: null } }]) {
        const res = await call("POST", path, { body });
        assert.equal(res.status, 410, path);
        assert.deepEqual(res.body, { message: MESSAGE });
      }
      assert.equal((await call("GET", path)).status, 410);
    }
  });

  test("an old path creates no account and no session, and logs only the path and user agent", async () => {
    const doctor = await app.doctor();
    const secret = { email: doctor.email, password: PASSWORD, name: "Secret Name", otp: "123456" };
    const before = [await Doctor.countDocuments(), await User.countDocuments()];
    const { result, lines } = await withLog(async () => {
      const res = await fetch(`${app.url}/api/auth/doctor-login`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "okhttp/4.12 \u00e9x" }, body: JSON.stringify(secret) });
      return { status: res.status, cookies: res.headers.getSetCookie() };
    });
    assert.equal(result.status, 410);
    assert.deepEqual(result.cookies, []);
    await call("POST", "/api/auth/doctor-register", { body: secret });
    assert.deepEqual([await Doctor.countDocuments(), await User.countDocuments()], before);
    assert.equal(lines.length, 1);
    assert.equal(lines[0], '[retired-doctor-route] POST /api/auth/doctor-login user-agent="okhttp/4.12 ?x"');
    for (const word of [doctor.email, "Secret Name", PASSWORD, "123456"]) assert.ok(!lines[0].includes(word), "nothing from the body is logged");
  });

  test("the current doctor signup and login work", async () => {
    const email = app.email("current");
    assert.equal((await call("POST", "/api/doctor/send-register-otp", { body: { email, name: "Asha Rao" } })).status, 200);
    const signup = await call("POST", "/api/doctor/register", { body: { name: "Asha Rao", email, password: PASSWORD, confirmPassword: PASSWORD, otp: app.codeFor(email) } });
    assert.equal(signup.status, 201);
    const login = await call("POST", "/api/doctor/login", { body: { email, password: PASSWORD } });
    assert.equal(login.status, 200);
    assert.equal(login.body.doctor.email, email);
    assert.equal((await call("GET", "/api/doctor/me", { token: login.body.accessToken })).status, 200);
    assert.equal((await call("POST", "/api/doctor/login", { body: { email, password: "wrong" } })).status, 401);
  });

  test("patient and admin login are unchanged", async () => {
    const patient = await app.user("user");
    const admin = await app.user("admin");
    const p = await call("POST", "/api/auth/login", { body: { email: patient.email, password: PASSWORD } });
    assert.equal(p.status, 200);
    assert.equal(p.body.user.role, "user");
    assert.equal((await call("POST", "/api/auth/login", { body: { email: patient.email, password: "wrong" } })).status, 400);
    const a = await call("POST", "/api/auth/admin-login", { body: { email: admin.email, password: PASSWORD } });
    assert.equal(a.status, 200);
    assert.equal(a.body.user.role, "admin");
  });
});
