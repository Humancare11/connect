// Phase 4.1: a white label patient joins the normal video call. The guard must never block what the call uses
// (CALL_ROUTES), and those routes, with the white label token, give the patient their own appointment only. The call
// room itself admits the patient only to their own appointment, and only once it is confirmed.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
// Presigned upload URLs are made locally by the AWS SDK; these values only let it sign.
process.env.AWS_S3_BUCKET = process.env.AWS_S3_BUCKET || "test-bucket";
process.env.AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID || "AKIATESTTESTTEST";
process.env.AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY || "test-secret-key";
process.env.AWS_REGION = process.env.AWS_REGION || "us-east-1";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const kit = require("./helpers/whiteLabelKit");
const Appointment = require("../models/Appointment");
const { isBlockedForWhiteLabel, CALL_ROUTES } = require("../middleware/blockWhiteLabelSessions");
const { decideAppointmentAccess } = require("../utils/appointmentRoomAccess");

const REFUSED = "not_available_in_white_label";

let env, wl1, wl2, confirmed, pending, othersAppt;
before(async () => {
  env = await kit.start({
    mount: (app) => {
      app.use("/api/appointments", require("../routes/appointments"));
      app.use("/api/rtc", require("../routes/rtc"));
      app.use("/api/upload", require("../routes/upload"));
    },
  });
  process.env.WHITE_LABEL_ENV = "staging";
  const { partner, key } = await kit.makePartner();
  const open = async (sub) => {
    const res = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token: kit.signPartnerToken(partner, key, { sub }) } });
    assert.equal(res.status, 200);
    return { token: res.body.accessToken, userId: res.body.user.id };
  };
  wl1 = await open("cust-call-1");
  wl2 = await open("cust-call-2");
  const doctorId = new mongoose.Types.ObjectId();
  const base = { doctorId, date: "2026-12-20", time: "10:00 AM", consultationPrice: 0 };
  confirmed = await Appointment.create({ ...base, patientId: wl1.userId, status: "confirmed" });
  pending = await Appointment.create({ ...base, patientId: wl1.userId, status: "pending" });
  othersAppt = await Appointment.create({ ...base, patientId: wl2.userId, status: "confirmed" });
});
after(async () => {
  await env.stop();
});

describe("the guard leaves the call routes open", () => {
  test("no rule blocks a call route, in any spelling", () => {
    assert.ok(CALL_ROUTES.length >= 3);
    for (const [method, route] of CALL_ROUTES) {
      const url = route.replace(/:[A-Za-z]+/g, "abc123");
      for (const variant of [url, `${url}/`, url.toUpperCase(), `${url}?x=1`]) {
        assert.equal(isBlockedForWhiteLabel(method, variant), false, `${method} ${variant} is blocked`);
      }
    }
  });

  test("the money and account routes stay blocked next to them", () => {
    assert.equal(isBlockedForWhiteLabel("POST", "/api/appointments"), true);
    assert.equal(isBlockedForWhiteLabel("POST", "/api/payments/create-intent"), true);
  });
});

describe("with the white label token", () => {
  test("the patient reads their own confirmed appointment", async () => {
    const res = await kit.call(env.base, "GET", `/api/appointments/patient/${confirmed._id}`, { token: wl1.token });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.status, "confirmed");
  });

  test("but not another patient's", async () => {
    const res = await kit.call(env.base, "GET", `/api/appointments/patient/${othersAppt._id}`, { token: wl1.token });
    assert.notEqual(res.body?.code, REFUSED, "refused by the guard rather than by the route");
    assert.ok([403, 404].includes(res.status), `got ${res.status}`);
  });

  test("TURN credentials are not refused by the guard", async () => {
    const res = await kit.call(env.base, "GET", "/api/rtc/ice-servers", { token: wl1.token });
    assert.notEqual(res.body?.code, REFUSED);
    assert.notEqual(res.status, 401);
    assert.notEqual(res.status, 403);
  });

  test("the call-chat upload is not refused by the guard", async () => {
    const res = await kit.call(env.base, "POST", "/api/upload/presign", { token: wl1.token, body: {} });
    assert.notEqual(res.body?.code, REFUSED);
    assert.notEqual(res.status, 401);
  });

  test("no token, no appointment", async () => {
    const res = await kit.call(env.base, "GET", `/api/appointments/patient/${confirmed._id}`);
    assert.equal(res.status, 401);
  });
});

describe("the call room", () => {
  test("admits the patient to their own confirmed appointment", async () => {
    const access = await decideAppointmentAccess({ userId: wl1.userId, role: "user" }, String(confirmed._id));
    assert.equal(access.allowed, true);
  });

  test("not before the doctor has confirmed", async () => {
    const access = await decideAppointmentAccess({ userId: wl1.userId, role: "user" }, String(pending._id));
    assert.equal(access.allowed, false);
    assert.equal(access.reason, "not_confirmed");
  });

  test("never to another patient's appointment", async () => {
    const access = await decideAppointmentAccess({ userId: wl1.userId, role: "user" }, String(othersAppt._id));
    assert.equal(access.allowed, false);
    assert.equal(access.reason, "not_participant");
  });
});

describe("upload scope for a white label session (Phase 6)", () => {
  const file = { originalName: "photo.png", contentType: "image/png", size: 1000 };
  const presign = (token, extra) => kit.call(env.base, "POST", "/api/upload/presign", { token, body: { ...file, ...extra } });

  test("a call file for the patient's own confirmed appointment", async () => {
    const res = await presign(wl1.token, { appointmentId: String(confirmed._id) });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.ok(res.body.uploadUrl);
  });

  test("a report for the booking being sent", async () => {
    const res = await presign(wl1.token, { purpose: "wl-booking-report" });
    assert.equal(res.status, 200, JSON.stringify(res.body));
  });

  test("refused: no appointment, someone else's, one not confirmed yet, or a made-up id", async () => {
    for (const extra of [{}, { appointmentId: String(othersAppt._id) }, { appointmentId: String(pending._id) }, { appointmentId: "nope" }, { purpose: "profilePhoto" }]) {
      const res = await presign(wl1.token, extra);
      assert.equal(res.status, 403, JSON.stringify(extra));
      assert.equal(res.body.code, "upload_not_allowed");
    }
  });

  test("a normal patient session is not affected", async () => {
    const User = require("../models/User");
    const Session = require("../models/Session");
    const { signAccessToken } = require("../middleware/verifyToken");
    const normal = await User.create({ name: "Normal", email: `normal${Date.now()}@example.com`, password: "x", role: "user" });
    const session = await Session.create({ userId: String(normal._id), role: "user", expiresAt: new Date(Date.now() + 3600e3) });
    const res = await presign(signAccessToken(normal, session._id), {});
    assert.equal(res.status, 200, JSON.stringify(res.body));
  });
});
