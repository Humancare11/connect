// A password reset token works once, and the reset step is rate limited. Doctors have their own route;
// patients, admins and other staff share the /api/auth one.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createDoctorApp } = require("./helpers/doctorApp");
const Doctor = require("../models/Doctor");
const User = require("../models/User");

const USED = "This reset link has already been used or has expired. Please request a new one.";
const textOf = (res) => res.body.message || res.body.msg;

describe("password reset", () => {
  const app = createDoctorApp();
  const { call, PASSWORD } = app;
  before(app.start);
  after(app.stop);

  const ROUTES = { doctor: "/api/doctor", user: "/api/auth" };
  const tokenFor = async (kind, email) => {
    assert.equal((await call("POST", `${ROUTES[kind]}/send-forgot-otp`, { body: { email } })).status, 200);
    const res = await call("POST", `${ROUTES[kind]}/verify-forgot-otp`, { body: { email, otp: app.codeFor(email) } });
    assert.equal(res.status, 200);
    return res.body.resetToken;
  };
  const reset = (kind, resetToken, newPassword) => call("POST", `${ROUTES[kind]}/reset-password`, { body: { resetToken, newPassword } });
  const accounts = {
    doctor: () => app.doctor(),
    patient: () => app.user("user"),
    admin: () => app.user("admin"),
  };
  const loginPath = { doctor: "/api/doctor/login", patient: "/api/auth/login", admin: "/api/auth/admin-login" };

  for (const who of ["doctor", "patient", "admin"]) {
    const kind = who === "doctor" ? "doctor" : "user";
    test(`${who}: the token works once, a refused password does not use it up, and old sessions end`, async () => {
      const { email, token: session } = await accounts[who]();
      const token = await tokenFor(kind, email);
      assert.equal((await reset(kind, token, "weak")).status, 400);
      assert.equal((await reset(kind, token, { $ne: 1 })).status, 400);
      assert.equal((await reset(kind, token, "NewPass1!a")).status, 200);
      const again = await reset(kind, token, "Attacker2!b");
      assert.equal(again.status, 401);
      assert.equal(textOf(again), USED);

      const login = (password) => call("POST", loginPath[who], { body: { email, password } });
      assert.equal((await login("NewPass1!a")).status, 200);
      assert.notEqual((await login("Attacker2!b")).status, 200);
      assert.notEqual((await login(PASSWORD)).status, 200);
      if (who === "doctor") assert.equal((await call("GET", "/api/doctor/me", { token: session })).status, 401);
    });

    test(`${who}: two requests with the same token at the same moment, only one wins`, async () => {
      const { email } = await accounts[who]();
      const token = await tokenFor(kind, email);
      const results = await Promise.all(["First1!aa", "Second2!bb", "Third3!cc"].map((p) => reset(kind, token, p)));
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 401, 401]);
    });
  }

  // The partner login page ("Forgot password?") uses the /api/auth route too.
  test("partner: the code goes to the login email, the new password works once, and the old one stops", async () => {
    const { email } = await app.user("partner");
    const token = await tokenFor("user", email);
    assert.equal((await reset("user", token, "weak")).status, 400);
    assert.equal((await reset("user", token, "NewPass1!a")).status, 200);
    assert.equal((await reset("user", token, "Attacker2!b")).status, 401);
    const { password } = await User.findOne({ email });
    assert.equal(await bcrypt.compare("NewPass1!a", password), true);
    assert.equal(await bcrypt.compare(PASSWORD, password), false);
  });

  test("an account that only used Google can set a password, once", async () => {
    const email = app.email("google");
    const doctor = await Doctor.create({ name: "Jane Roe", email, googleId: "g-1" });
    await Doctor.collection.updateOne({ _id: doctor._id }, { $unset: { password: "" } });
    const token = await tokenFor("doctor", email);
    assert.equal((await reset("doctor", token, "NewPass1!a")).status, 200);
    assert.equal((await reset("doctor", token, "Other2!bbb")).status, 401);
  });

  test("a second token stops working once the first changed the password", async () => {
    const { email } = await app.doctor();
    const first = await tokenFor("doctor", email);
    const second = await tokenFor("doctor", email);
    assert.equal((await reset("doctor", second, "NewPass1!a")).status, 200);
    assert.equal((await reset("doctor", first, "Other2!bbb")).status, 401);
  });

  test("tokens of the other kind, other purposes and the earlier format are refused", async () => {
    const doctor = await app.doctor();
    const patient = await app.user("user");
    assert.equal((await reset("user", await tokenFor("doctor", doctor.email), "NewPass1!a")).status, 400);
    assert.equal((await reset("doctor", await tokenFor("user", patient.email), "NewPass1!a")).status, 400);
    assert.equal((await reset("doctor", doctor.token, "NewPass1!a")).status, 400);
    const earlier = jwt.sign({ email: doctor.email, role: "doctor", purpose: "password-reset" }, process.env.JWT_SECRET, { expiresIn: "15m" });
    assert.equal(textOf(await reset("doctor", earlier, "NewPass1!a")), USED);
    assert.equal((await reset("doctor", "nonsense", "NewPass1!a")).status, 401);
  });

  test("a reset token is not a login", async () => {
    const { email } = await app.doctor();
    assert.equal((await call("GET", "/api/doctor/me", { token: await tokenFor("doctor", email) })).status, 401);
  });

  test("the reset step is limited per account, without affecting others", async () => {
    const { email } = await app.user("user");
    const token = await tokenFor("user", email);
    for (let i = 0; i < 10; i += 1) assert.equal((await reset("user", token, "weak")).status, 400);
    const limited = await reset("user", token, "NewPass1!a");
    assert.equal(limited.status, 429);
    assert.match(textOf(limited), /^Too many password reset attempts\. Please wait \d+ minutes and try again\.$/);
    const other = await app.user("user");
    assert.equal((await reset("user", await tokenFor("user", other.email), "NewPass1!a")).status, 200);
    assert.ok(await User.exists({ email }));
  });

  test("forgot password refuses input that is not text", async () => {
    for (const base of Object.values(ROUTES)) {
      assert.equal((await call("POST", `${base}/send-forgot-otp`, { body: { email: { $ne: null } } })).status, 400);
      assert.equal((await call("POST", `${base}/verify-forgot-otp`, { body: { email: { $ne: null }, otp: "123456" } })).status, 400);
    }
  });
});
