// CALL_REPORT_V3=1 against the real server: the report names who did what (also for events a
// client triggers), a link open is recorded before the camera check, and where each person
// connected from (country + network, offline) with a VPN/proxy hint that is also sent to that person.
// The address lookup needs the free DB-IP country + ASN files in backend/data (git-ignored);
// those cases skip when they are not installed.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { startStack, sleep } = require("../helpers/signalingStack");

const DATA = path.join(__dirname, "..", "..", "data");
const HAVE_IP_DATA = fs.existsSync(path.join(DATA, "dbip-asn-lite.mmdb")) && fs.existsSync(path.join(DATA, "dbip-country-lite.mmdb"));
const HETZNER = "5.9.0.1"; // hosting network, Germany
const JIO = "49.36.0.1"; // mobile network, India

let stack;
test.before(async () => {
  stack = await startStack({ env: { CALL_REPORT_V3: "1", TRUST_PROXY: "1", DIRECT_CALL_IP_LOGGING_ENABLED: "true" } });
});
test.after(async () => {
  await stack?.stop();
});

const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const adminToken = () => stack.tokens.admin.accessToken;
async function getJson(url) {
  const res = await fetch(`${stack.baseUrl}${url}`, { headers: bearer(adminToken()) });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
async function eventually(fn, ms = 6000) {
  const deadline = Date.now() + ms;
  let last;
  while (Date.now() < deadline) {
    last = await fn();
    if (last.ok) return last.value;
    await sleep(150);
  }
  assert.fail(`condition not met in ${ms}ms: ${JSON.stringify(last?.value ?? last).slice(0, 600)}`);
}

test("appointment: country, network and the VPN hint are in the report; the hosting-network person is told, the other is not", { skip: !HAVE_IP_DATA && "DB-IP files not installed" }, async () => {
  const id = await stack.makeAppointment("confirmed");
  const doctor = await stack.connect({ token: stack.tokens.doctor.accessToken, forwardedFor: HETZNER });
  const patient = await stack.connect({ token: stack.tokens.patient.accessToken, forwardedFor: JIO });
  await stack.joinAppointment(doctor, "doctor", { appointmentId: id });
  await stack.joinAppointment(patient, "patient", { appointmentId: id });
  const hint = await stack.waitFor(doctor, "vpn-hint", { timeout: 5000 });
  assert.ok(["hosting", "different_country"].includes(hint.hint), JSON.stringify(hint));
  const view = await eventually(async () => {
    const r = await getJson(`/api/call-reports/${id}`);
    const d = r.body.participants?.find((p) => p.role === "doctor");
    return { ok: Boolean(d?.network), value: r.body };
  });
  const d = view.participants.find((p) => p.role === "doctor");
  const p = view.participants.find((x) => x.role === "patient");
  assert.equal(d.country, "Germany");
  assert.match(d.network, /Hetzner/);
  assert.ok(d.vpnHint, "the doctor on a hosting network is flagged");
  assert.equal(p.country, "India");
  assert.match(p.network, /Jio/);
  assert.equal(p.vpnHint, "", "a mobile network is not flagged");
  assert.ok(view.timeline.some((e) => e.type === "network_hint" && e.role === "doctor" && /Doctor connected from Germany/.test(e.summary)));
  await sleep(300);
  assert.equal(patient.events.some((e) => e.event === "vpn-hint"), false, "the other person gets no notice");
  doctor.close();
  patient.close();
});

test("without the address data nothing breaks: no hint, no country, the call still joins", async () => {
  const id = await stack.makeAppointment("confirmed");
  const doctor = await stack.connect({ token: stack.tokens.doctor.accessToken }); // a loopback address has no lookup
  await stack.joinAppointment(doctor, "doctor", { appointmentId: id });
  await sleep(500);
  assert.equal(doctor.events.some((e) => e.event === "vpn-hint"), false);
  const r = await getJson(`/api/call-reports/${id}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.participants.find((p) => p.role === "doctor")?.country || "", "");
  doctor.close();
});

test("direct PIN room: a client-triggered event names the doctor, and the link open is on the timeline", async () => {
  const { encryptPin } = require("../../utils/directPinCrypto");
  const roomId = crypto.randomBytes(16).toString("hex");
  await stack.models.DirectVideoRoom.create({
    roomId,
    createdBy: stack.ids.patientId,
    createdByName: "Signal Patient",
    status: "active",
    expiresAt: new Date(Date.now() + 3600_000),
    doctorPinEncrypted: encryptPin("111111"),
    patientPinEncrypted: encryptPin("222222"),
  });
  // Somebody opens the link: the page asks for the room status first.
  const guestId = "guest-v3-doctor-0001";
  const status = await fetch(`${stack.baseUrl}/api/direct-video-room/${roomId}/status?guestId=${guestId}`);
  assert.equal(status.status, 200);
  const s = await stack.connect();
  s.emit("verify-direct-pin", { roomId, pin: "111111", guestId });
  const ok = await stack.waitFor(s, "direct-pin-ok");
  s.close();
  const doctor = await stack.connect();
  doctor.emit("join-direct-room", { roomId, guestId, sessionToken: ok.sessionToken });
  await stack.waitFor(doctor, "direct-room-joined");
  doctor.emit("direct-ice-restart-request", { roomId }); // the client's own recovery
  const view = await eventually(async () => {
    const r = await getJson(`/api/direct-video-room/${roomId}/events`);
    const auto = r.body.timeline?.find((e) => e.type === "auto_reconnect");
    return { ok: Boolean(auto), value: r.body };
  });
  const auto = view.timeline.find((e) => e.type === "auto_reconnect");
  assert.equal(auto.role, "doctor");
  assert.match(auto.summary, /^Doctor's connection tried to reconnect automatically/);
  const opened = view.timeline.find((e) => e.type === "link_opened");
  assert.ok(opened, "the link open is recorded");
  assert.match(opened.summary, /opened the call link/);
  // Opening it again right away is not another entry.
  await fetch(`${stack.baseUrl}/api/direct-video-room/${roomId}/status?guestId=${guestId}`);
  await sleep(300);
  const again = await getJson(`/api/direct-video-room/${roomId}/events`);
  assert.equal(again.body.timeline.filter((e) => e.type === "link_opened").length, 1);
  doctor.close();
});

test("a dropped connection reads in plain words (the socket's own reason)", async () => {
  const roomId = await stack.makeDirectRoom();
  const a = await stack.connect();
  const answer = stack.waitFor(a, "direct-room-joined");
  a.emit("join-direct-room", { roomId, guestId: "guest-v3-drop-0001", name: "Guest" });
  await answer;
  a.disconnect(); // a client-side close, as a closed tab would be
  const view = await eventually(async () => {
    const r = await getJson(`/api/direct-video-room/${roomId}/events`);
    const d = r.body.timeline?.find((e) => e.type === "disconnected");
    return { ok: Boolean(d), value: r.body };
  });
  const d = view.timeline.find((e) => e.type === "disconnected");
  assert.doesNotMatch(d.summary, /reason unknown/);
  assert.match(d.summary, /left or closed the page|Left the call|They left or closed the page|closed/i);
});
