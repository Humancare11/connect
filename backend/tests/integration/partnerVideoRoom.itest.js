// A partner case's video link against the REAL server.js: the link is made by the existing API, both PINs open the room,
// and the team sees who is in it. Every room of the test is in an in-memory MongoDB.
// Run with:  npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const { startStack } = require("../helpers/signalingStack");

let stack;
test.before(async () => { stack = await startStack({ env: { PARTNER_PORTAL_V2: "true", PARTNER_PORTAL_VIDEO: "true", PARTNER_CASE_ADMIN_EMAIL: "", PARTNER_CASE_DOCTOR_EMAIL: "" } }); });
test.after(async () => { await stack?.stop(); });

test("both PINs of the case open the room, and the team sees who is there", async () => {
  const { models: { User }, ids, waitFor } = stack, Partner = require("../../models/Partner"), PartnerCase = require("../../models/PartnerCase");
  const partner = await Partner.create({ partnerCode: "ITV", companyName: "Co ITV", slug: "itv", status: "active", createdBy: ids.adminId });
  const user = await User.create({ name: "Meera", email: "meera@signal.invalid", password: "x", role: "partner", partner: partner._id });
  const id = String((await PartnerCase.create({
    caseNumber: "HC-IT-1", partner: partner._id, submittedBy: user._id, serviceType: "teleconsultation", status: "assigned", patient: { name: "Asha Patel", complaint: "Fever" },
    portal: { stage: "ready", rev: 1, zone: "UTC", offer: { id: "o1", doctorId: ids.doctorId, doctor: "Signal Doctor", feeCents: 9000, currency: "usd", at: new Date(Date.now() + 36e5) }, log: [{ at: new Date(), who: "x", side: "team", action: "x", text: "x" }] },
  }))._id);
  const call = async (path, body) => {
    const r = await fetch(stack.baseUrl + path, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${stack.tokens.admin.accessToken}` }, body: JSON.stringify(body || {}) });
    const x = await r.json(); assert.ok(r.ok, `${path}: ${r.status} ${JSON.stringify(x)}`); return x;
  };
  const cases = "/api/admin/partner-cases/portal", { room } = await call("/api/direct-video-room", { note: "HC-IT-1", expiresInHours: 72, doctorId: ids.doctorId });
  await call(`${cases}/cases/${id}/act`, { action: "room", data: { roomId: room.roomId, instead: "" } });
  const pins = await call(`${cases}/cases/${id}/pins`), live = async () => (await call(`${cases}/links/live/search`, { ids: [id] }))[id];
  assert.equal(pins.link, room.joinLink);
  assert.deepEqual(await live(), { doctor: false, patient: false });

  const join = async (pin, guestId) => {
    const s = await stack.connect();
    s.emit("verify-direct-pin", { roomId: room.roomId, pin, guestId });
    const { role, sessionToken } = await waitFor(s, "direct-pin-ok");
    s.emit("join-direct-room", { roomId: room.roomId, guestId, sessionToken });
    await waitFor(s, "direct-room-joined");
    return [s, role];
  };
  const [patient, a] = await join(pins.patient, "guest-patient-1");
  assert.equal(a, "patient");
  assert.deepEqual(await live(), { doctor: false, patient: true });
  const [, b] = await join(pins.doctor, "guest-doctor-1");
  assert.equal(b, "doctor");
  assert.deepEqual(await live(), { doctor: true, patient: true });
  patient.close();
  for (let i = 0; i < 40 && (await live()).patient; i += 1) await stack.sleep(50);
  assert.deepEqual(await live(), { doctor: true, patient: false });
  assert.ok(!stack.logs().includes(pins.doctor) && !stack.logs().includes(pins.patient));
});
