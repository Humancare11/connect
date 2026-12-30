// Video links of partner cases, over real HTTP with the REAL and unchanged Direct Video routes. In-memory MongoDB only.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const { startPartnerApi } = require("./helpers/partnerApi");

process.env.PARTNER_PORTAL_V2 = "true";
process.env.FRONTEND_URL = "https://site.example,https://other.example";
delete process.env.PARTNER_CASE_ADMIN_EMAIL;
const HOUR = 36e5, soon = () => new Date(Date.now() + 5 * HOUR);
const live = new Map();
let api, A, B, WL, admin, second, doctorId, PartnerCase, Room, mails;

before(async () => {
  mails = [];
  require("../utils/sendEmail").sendBookingNotificationEmail = async (to, payload) => { mails.push({ to, payload }); };
  api = await startPartnerApi({ directVideo: true, shared: { directRoomSockets: live } });
  PartnerCase = require("../models/PartnerCase"); Room = require("../models/DirectVideoRoom");
  await PartnerCase.init();
  A = await api.company("AAA"); B = await api.company("BBB"); WL = await api.company("WLL", { kind: "white-label" });
  admin = await api.staff("admin"); second = await api.staff("superadmin");
  doctorId = (await require("../models/Doctor").collection.insertOne({ name: "Dr. Anita Rao", email: "rao@x.example" })).insertedId;
});
after(() => api.stop());
beforeEach(async () => { process.env.PARTNER_PORTAL_VIDEO = "true"; process.env.PARTNER_CASE_DOCTOR_EMAIL = ""; live.clear(); mails.length = 0; await Promise.all([PartnerCase.deleteMany({}), Room.deleteMany({})]); });

const partner = (method, path, body, who = A) => api.call(method, `/api/partner/portal${path}`, { body, token: who.token });
const team = (method, path, body, token = admin) => api.call(method, `/api/admin/partner-cases/portal${path}`, { body, token });
const direct = (method, path, body, token = admin) => api.call(method, `/api/direct-video-room${path}`, { body, token });
const act = (id, action, data, token) => team("POST", `/cases/${id}/act`, { action, data }, token);
const ok = async (r) => { const x = await r; assert.ok(x.status < 300, x.text); return x.body; };
const error = async (r, status, code) => { const x = await r; assert.equal(x.status, status, x.text); if (code) assert.equal(x.body.code, code, x.text); };
let n = 0;
async function make({ stage = "ready", at = soon(), who = A, ...more } = {}) {
  n += 1;
  const status = { approved: "assigned", ready: "assigned", live: "in-progress", done: "completed" }[stage];
  return String((await PartnerCase.create({
    caseNumber: `HC-V-${n}`, partner: who.partner._id, submittedBy: who.user._id, serviceType: "teleconsultation", status, assignedDoctor: doctorId, patient: { name: "Asha Patel", complaint: "High fever" },
    portal: { stage, rev: 1, zone: "Asia/Kolkata", offer: { id: "o1", doctorId, doctor: "Dr. Anita Rao", feeCents: 9000, currency: "usd", at }, gop: { limitCents: 10000, currency: "usd", by: "Meera" }, log: [{ at: new Date(), who: "Sam", side: "team", action: "x", text: "Made" }] }, ...more,
  }))._id);
}
const newRoom = async (body = {}, token = admin) => (await ok(direct("POST", "", { expiresInHours: 72, note: "HC-V", ...body }, token)));
// What the page does: make a room with the existing API, then put its id on the case.
async function link(id, instead = "", token = admin) { const r = await newRoom({}, token); return { ...r, view: await ok(act(id, "room", { roomId: r.room.roomId, instead }, token)) }; }

test("confirm first, make the link later: the doctor is told once, at the confirmation", async () => {
  process.env.PARTNER_CASE_DOCTOR_EMAIL = "true";
  const at = new Date(Date.now() + 100 * HOUR), id = await make({ stage: "approved", at });
  const c = await ok(act(id, "open", {}));
  assert.deepEqual([c.stage, c.link, c.video.room, c.video.from, c.todo], ["ready", "", null, +at - 48 * HOUR, null]);
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(mails.map((m) => m.payload.badge), ["Visit confirmed"]);
  const p = (await partner("GET", `/cases/${id}`)).body;
  assert.deepEqual([p.stage, p.video.from, p.video.room], ["ready", +at - 48 * HOUR, null]);
  // Too early: 100 hours before. When 48 hours are left it is a task for the team.
  await error(act(id, "room", { roomId: (await newRoom()).room.roomId, instead: "" }), 409);
  await PartnerCase.updateOne({ _id: id }, { $set: { "portal.offer.at": new Date(Date.now() + 48.1 * HOUR) } });
  await error(act(id, "room", { roomId: (await newRoom()).room.roomId, instead: "" }), 409, "too_early");
  await PartnerCase.updateOne({ _id: id }, { $set: { "portal.offer.at": new Date(Date.now() + 47.9 * HOUR) } });
  assert.equal((await team("POST", "/cases/search", { tab: "mine" })).body.items[0].todo.id, "room");
  const made = await link(id);
  assert.deepEqual([made.view.link, made.view.todo, made.view.video.room.state], [made.room.joinLink, null, "open"]);
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(mails.length, 1);
  assert.ok(!JSON.stringify(mails).includes(made.doctorPin) && !JSON.stringify(mails).includes(made.room.roomId));
});

test("the doctor's PIN never reaches a partner, and no PIN is saved or logged", async () => {
  const lines = [], keep = {};
  for (const k of ["log", "info", "warn", "error"]) { keep[k] = console[k]; console[k] = (...x) => lines.push(JSON.stringify(x)); }
  try {
    const id = await make(), { doctorPin, patientPin, room } = await link(id);
    const mine = await partner("POST", `/cases/${id}/pins`);
    assert.deepEqual(mine.body, { link: room.joinLink, patient: patientPin });
    assert.deepEqual((await team("POST", `/cases/${id}/pins`)).body, { link: room.joinLink, patient: patientPin, doctor: doctorPin });
    const secret = await Room.findOne({ roomId: room.roomId }).lean();
    for (const r of [mine, await partner("GET", `/cases/${id}`), await partner("POST", "/cases/search", { tab: "all" })]) for (const x of [doctorPin, secret.doctorPinEncrypted, "doctorPin", '"doctor":"' + doctorPin]) assert.ok(!r.text.includes(x));
    for (const r of [await partner("GET", `/cases/${id}`), await team("GET", `/cases/${id}`), await team("POST", "/links/search", {})]) assert.ok(!r.text.includes(patientPin) && !r.text.includes(doctorPin));
    const saved = JSON.stringify(await PartnerCase.findById(id).lean());
    assert.ok(!saved.includes(patientPin) && !saved.includes(doctorPin) && !lines.join().includes(patientPin) && !lines.join().includes(doctorPin));

    // The history says who opened them. The partner does not see the line of our team.
    // The page asks every time it opens. Hours later it is still one line for each person, and nothing is written.
    const back = (d) => new Date(new Date(d) - 5 * HOUR), old = await PartnerCase.findById(id).lean();
    await PartnerCase.collection.updateOne({ _id: old._id }, { $set: { "portal.log": old.portal.log.map((l) => ({ ...l, at: back(l.at) })), "portal.rooms": old.portal.rooms.map((r) => ({ ...r, at: back(r.at) })) } });
    for (const call of [partner, team, partner, team]) await ok(call("POST", `/cases/${id}/pins`));
    assert.equal((await PartnerCase.findById(id).lean()).portal.rev, old.portal.rev);
    const log = async (call) => (await call("GET", `/cases/${id}`)).body.log.filter((l) => /PIN/.test(l.text)).map((l) => l.who);
    assert.deepEqual(await log(team), ["Partner AAA", "Sam Staffname"]);
    assert.deepEqual(await log(partner), ["Partner AAA"]);

    // Changed on the Direct Video page: the new one is shown.
    const { pin } = await ok(direct("POST", `/${room.roomId}/regenerate-pin`, { role: "patient" }));
    assert.equal((await partner("POST", `/cases/${id}/pins`)).body.patient, pin);

    // Another link is written down again, once, also when two pages open at the same moment.
    await ok(act(id, "room", { roomId: (await newRoom()).room.roomId, instead: room.roomId }));
    await Promise.all([1, 2, 3].map(() => ok(partner("POST", `/cases/${id}/pins`))));
    assert.deepEqual(await log(partner), ["Partner AAA", "Partner AAA"]);
  } finally { Object.assign(console, keep); }
});

test("who may not: another company, a partner, white label, a wrong step, and somebody else's room", async () => {
  const id = await make(), { room } = await link(id);
  await error(partner("POST", `/cases/${id}/pins`, undefined, B), 404, "not_found");
  for (const action of ["room", "roomClosed", "roomLonger"]) await error(partner("POST", `/cases/${id}/act`, { action, data: { roomId: room.roomId } }), 403, "not_allowed");
  for (const path of ["/links/search", "/links/live/search"]) assert.equal((await partner("POST", path, {})).status, 404);
  for (const path of ["/api/admin/partner-cases/portal/links/search", `/api/direct-video-room/${room.roomId}/pins`]) assert.ok([401, 403].includes((await api.call(path.endsWith("pins") ? "GET" : "POST", path, { token: A.token })).status));

  const white = await make({ who: WL, source: "white-label" }), fresh = (await newRoom()).room.roomId;
  await error(act(white, "room", { roomId: fresh, instead: "" }), 409, "white_label_case");
  await error(team("POST", `/cases/${white}/pins`), 409, "white_label_case");
  assert.equal((await team("POST", "/links/search", {})).body.total, 1);
  for (const stage of ["approved", "done"]) await error(act(await make({ stage }), "room", { roomId: fresh, instead: "" }), 409, "wrong_step");
  await error(act(await make({ serviceType: "house-call" }), "room", { roomId: fresh, instead: "" }), 400);

  const other = await make();
  await error(act(other, "room", { roomId: room.roomId, instead: "" }), 409, "room"); // on another case
  await error(act(other, "room", { roomId: (await newRoom({}, second)).room.roomId, instead: "" }), 409, "room"); // made by another admin
  await error(act(other, "room", { roomId: (await newRoom({ expiresInHours: 1 })).room.roomId, instead: "" }), 409, "room"); // ends before the visit
  await error(act(other, "room", { roomId: "a".repeat(48), instead: "" }), 409, "room");
  await error(act(other, "room", { roomId: "../x", instead: "" }), 400);
  await assert.rejects(PartnerCase.updateOne({ _id: other }, { $set: { "portal.rooms": [{ roomId: room.roomId }] } }), { code: 11000 });
});

test("two presses, and two admins at once, leave one link on the case", async () => {
  const id = await make(), one = (await newRoom()).room.roomId, two = (await newRoom({}, second)).room.roomId;
  const all = await Promise.all([act(id, "room", { roomId: one, instead: "" }), act(id, "room", { roomId: one, instead: "" }), act(id, "room", { roomId: two, instead: "" }, second)]);
  assert.ok(all.every((r) => [200, 409].includes(r.status)), all.map((r) => r.text).join());
  const c = await PartnerCase.findById(id).lean();
  assert.equal(c.portal.rooms.length, 1);
  assert.equal(c.portal.log.filter((l) => l.action === "room").length, 1);
});

test("a new link replaces the old one, which the team is asked to close", async () => {
  const id = await make(), first = await link(id);
  assert.equal((await ok(partner("POST", `/cases/${id}/act`, { action: "linkSent", data: { how: "copied" } }))).linkSent.how, "copied");
  const next = await link(id, first.room.roomId);
  assert.deepEqual([next.view.link, next.view.todo.id, next.view.video.old.map((r) => r.id)], [next.room.joinLink, "close", [first.room.roomId]]);
  const p = (await partner("GET", `/cases/${id}`)).body;
  assert.deepEqual([p.link, p.linkSent, p.video.changed, p.video.old], [next.room.joinLink, null, true, undefined]);
  assert.equal((await Room.findOne({ roomId: first.room.roomId }).lean()).status, "active"); // nothing closes by itself
  await error(act(id, "roomClosed", { roomId: first.room.roomId }), 409); // not closed yet
  await ok(direct("POST", `/${first.room.roomId}/close`));
  const after = await ok(act(id, "roomClosed", { roomId: first.room.roomId }));
  assert.deepEqual([after.todo, after.video.old, after.video.room.state], [null, [], "open"]);
});

test("another doctor, another time or a cancelled case: the old room must be closed", async () => {
  const id = await make(), { room } = await link(id), offer = (at, more) => ({ doctor: "Dr. Typed Name", at: +at, fee: 9000, zone: "Asia/Kolkata", ...more });
  const c = await ok(act(id, "offer", offer(soon())));
  assert.deepEqual([c.stage, c.link, c.todo.id, c.video.old.length], ["approved", "", "close", 1]);
  // The partner asks for another option after a new price: that visit is gone too, and the partner sees nothing of it.
  const price = await make(), kept = await link(price), v = await PartnerCase.findById(price).lean();
  const dearer = await ok(act(price, "offer", { at: +v.portal.offer.at, fee: 20000, zone: "Asia/Kolkata", doctor: "Dr. Other Name" }));
  assert.equal(dearer.stage, "offer");
  const asked = await ok(partner("POST", `/cases/${price}/act`, { action: "again", data: { offer: dearer.offer.id, text: "A lower price" } }));
  assert.deepEqual([asked.stage, asked.link], ["sent", ""]);
  assert.equal((await ok(team("GET", `/cases/${price}`))).video.old[0].id, kept.room.roomId);
  await PartnerCase.deleteOne({ _id: price });

  const gone = await make(), second = await link(gone);
  const x = await ok(act(gone, "cancel", { text: "The patient feels better" }));
  assert.deepEqual([x.stage, x.todo.id, x.video.old[0].id], ["cancelled", "close", second.room.roomId]);
  assert.equal((await team("POST", "/cases/search", { tab: "mine" })).body.total, 2);
  // An old room that ended by itself needs nothing any more.
  await Room.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await ok(team("GET", `/cases/${gone}`))).todo, null);
  assert.equal(room.status, "active");
});

test("a link that ended or was closed: no PINs, a task for the team, and it can be kept open longer", async () => {
  const id = await make(), { room } = await link(id);
  await Room.updateOne({ roomId: room.roomId }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  let c = await ok(team("GET", `/cases/${id}`));
  assert.deepEqual([c.video.room.state, c.todo.id], ["expired", "room"]);
  await error(partner("POST", `/cases/${id}/pins`), 409, "room");
  await error(act(id, "roomLonger", { roomId: room.roomId }), 409); // not longer yet
  await ok(direct("POST", `/${room.roomId}/extend`, { extraHours: 72 }));
  c = await ok(act(id, "roomLonger", { roomId: room.roomId }));
  assert.deepEqual([c.video.room.state, c.todo], ["open", null]);
  await ok(direct("POST", `/${room.roomId}/close`));
  c = await ok(team("GET", `/cases/${id}`));
  assert.deepEqual([c.video.room.state, c.todo.id], ["closed", "room"]);
  await error(team("POST", `/cases/${id}/pins`), 409, "room");
  await error(act(id, "room", { roomId: (await newRoom()).room.roomId, instead: "" }), 409, "already_made"); // the page must have seen the closed one
});

test("switched off: nothing new works, and pasting a link is as before", async () => {
  const id = await make(), { room } = await link(id), approved = await make({ stage: "approved" });
  process.env.PARTNER_PORTAL_VIDEO = "";
  await error(act(id, "room", { roomId: room.roomId, instead: "" }), 404, "video_off");
  await error(team("POST", `/cases/${id}/pins`), 404, "video_off");
  await error(team("POST", "/links/search", {}), 404, "video_off");
  await error(act(approved, "open", {}), 400); // needs a link, as before
  const c = await ok(act(approved, "open", { videoLink: "https://video.example/a" }));
  assert.deepEqual([c.stage, c.link, c.video, c.todo], ["ready", "https://video.example/a", null, null]);
  assert.equal((await ok(team("GET", `/cases/${id}`))).link, room.joinLink); // a link that exists stays on the case
  // Switched on again, a pasted link is still the link, and can be replaced by a room or by another pasted one.
  process.env.PARTNER_PORTAL_VIDEO = "true";
  const on = await ok(team("GET", `/cases/${approved}`));
  assert.deepEqual([on.link, on.video.room, on.todo], ["https://video.example/a", null, null]);
  assert.equal((await ok(act(approved, "link", { videoLink: "https://video.example/b" }))).link, "https://video.example/b");
  assert.equal((await link(approved, "pasted")).view.video.changed, true);
  assert.equal((await ok(act(approved, "link", { videoLink: "https://video.example/c" }))).todo.id, "close");
});

test("the Video links page, and who is in the room", async () => {
  const none = await make(), id = await make({ at: new Date(Date.now() + 9 * HOUR) }), { room } = await link(id);
  const list = (await team("POST", "/links/search", { limit: 1 })).body;
  assert.deepEqual([list.total, list.items.map((r) => r.id)], [2, [none]]); // the one without a link comes first
  assert.equal((await team("POST", "/links/search", { skip: 1 })).body.items[0].id, id);
  const who = async () => (await team("POST", "/links/live/search", { ids: [id, none] })).body;
  assert.deepEqual(await who(), { [id]: { doctor: false, patient: false } });
  live.set("s1", { roomId: room.roomId, guestId: "g1", role: "patient" }); live.set("s2", { roomId: "other", guestId: "g2", role: "doctor" });
  assert.deepEqual(await who(), { [id]: { doctor: false, patient: true } });
  live.set("s3", { roomId: room.roomId, guestId: "g3" }); // no role: it is left out instead of guessed
  assert.deepEqual(await who(), {});
});
