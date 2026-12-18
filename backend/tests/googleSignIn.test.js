// Google sign-in accepts only tokens issued to our own client ids. Google itself is faked: no request leaves the process.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const { allowedGoogleClientIds, warnIfGoogleNotConfigured } = require("../utils/googleToken");

const WEB = "web.apps.googleusercontent.com";
const ANDROID = "android.apps.googleusercontent.com";
const IOS = "ios.apps.googleusercontent.com";
const UNAVAILABLE = "Google sign-in is temporarily unavailable. Please sign in with your email and password.";
const OTHER_APP = "This Google sign-in was not issued for Humancare Connect. Please try again.";

describe("Google sign-in", () => {
  const app = createDoctorApp();
  let google, asked;
  before(app.start);
  after(app.stop);
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = WEB;
    process.env.GOOGLE_ALLOWED_CLIENT_IDS = ` ${ANDROID}, ${IOS},`;
    asked = [];
    google = { aud: WEB, sub: "g-1", email: app.email("google"), name: "Jane Roe", email_verified: true };
    const answer = (status, body) => ({ ok: status < 400, status, json: async () => body });
    app.outside = async (url) => {
      asked.push(url.split("?")[0]);
      if (google.down) throw new TypeError("fetch failed");
      if (google.status) return answer(google.status, {});
      if (url.startsWith("https://oauth2.googleapis.com/tokeninfo?access_token=")) return answer(200, { aud: google.aud, sub: google.tokenSub || google.sub });
      if (url === "https://www.googleapis.com/oauth2/v3/userinfo") return answer(200, google);
      throw new Error(`unexpected call: ${url}`);
    };
  });

  const asDoctor = (accessToken = "token") => app.call("POST", "/api/auth/google-doctor", { body: { accessToken } });
  const asPatient = (extra = {}) => app.call("POST", "/api/auth/google", { body: { accessToken: "token", ...extra } });

  test("existing and new doctors sign in with the web and the app client ids", async () => {
    const d = await app.doctor();
    for (const aud of [WEB, ANDROID, IOS]) {
      Object.assign(google, { aud, email: d.email, sub: "g-doctor" });
      const res = await asDoctor();
      assert.equal(res.status, 200, aud);
      assert.equal(res.body.doctor.id, d.id);
      assert.equal((await app.call("GET", "/api/doctor/me", { token: res.body.accessToken })).status, 200);
    }
    Object.assign(google, { email: app.email("new"), sub: "g-new" });
    assert.equal((await asDoctor()).status, 201);
  });

  test("existing patients sign in; a new one is still asked to complete the profile", async () => {
    const p = await app.user("user");
    Object.assign(google, { aud: ANDROID, email: p.email, sub: "g-patient" });
    const res = await asPatient();
    assert.equal(res.status, 200);
    assert.equal(res.body.user._id, p.id);
    Object.assign(google, { email: app.email("fresh"), sub: "g-fresh" });
    assert.equal((await asPatient()).body.isNewUser, true);
  });

  test("a token of another app is refused before the profile is read, and links nothing", async () => {
    const d = await app.doctor();
    const p = await app.user("user");
    for (const aud of ["evil.apps.googleusercontent.com", undefined, "", `${WEB}.evil.com`]) {
      for (const [email, signIn] of [[d.email, asDoctor], [p.email, asPatient]]) {
        Object.assign(google, { aud, email });
        asked = [];
        const res = await signIn();
        assert.equal(res.status, 401);
        assert.equal(res.body.msg, OTHER_APP);
        assert.equal(res.cookie, "");
        assert.deepEqual(asked, ["https://oauth2.googleapis.com/tokeninfo"]);
      }
    }
    assert.equal((await Doctor.findById(d.id)).googleId, "");
    assert.ok(!(await User.findById(p.id)).googleId);
  });

  test("the token and the profile must be the same Google account", async () => {
    google.tokenSub = "someone-else";
    assert.equal((await asDoctor()).status, 401);
  });

  test("without any client id it fails closed and never calls Google", async () => {
    for (const signIn of [asDoctor, asPatient]) {
      process.env.GOOGLE_CLIENT_ID = " ";
      process.env.GOOGLE_ALLOWED_CLIENT_IDS = "";
      const res = await signIn();
      assert.equal(res.status, 503);
      assert.equal(res.body.msg, UNAVAILABLE);
    }
    assert.deepEqual(asked, []);
  });

  test("Google down, refusing, or an unverified email", async () => {
    google.down = true;
    assert.deepEqual([(await asDoctor()).status, (await asDoctor()).body.msg], [503, UNAVAILABLE]);
    google.down = false;
    google.status = 500;
    assert.equal((await asDoctor()).status, 503);
    google.status = 400;
    assert.equal((await asDoctor()).status, 401);
    google.status = 0;
    google.email_verified = "false";
    assert.equal((await asDoctor()).status, 403);
    assert.equal((await asDoctor({ $ne: 1 })).status, 401);
  });

  test("configuration and the startup message", () => {
    assert.deepEqual(allowedGoogleClientIds({ GOOGLE_CLIENT_ID: "a", GOOGLE_ALLOWED_CLIENT_IDS: "b, a ,,c" }), ["a", "b", "c"]);
    const lines = [];
    warnIfGoogleNotConfigured({}, (line) => lines.push(line));
    warnIfGoogleNotConfigured({ GOOGLE_CLIENT_ID: "a" }, (line) => lines.push(line));
    assert.deepEqual(lines, ["[config] GOOGLE_CLIENT_ID is missing: Google sign-in is disabled"]);
  });
});
