// Alerts for open dashboards: who hears what, never another company, and "the video call has started" once per visit.
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const { Server } = require("socket.io");
const { io: connect } = require("socket.io-client");
const { startPartnerApi } = require("./helpers/partnerApi");
const { ADMIN_ALERTS_ROOM } = require("../services/admin/adminAlertEvents");
const { NAMESPACE, EVENT, startAlerts, _internals } = require("../services/partnerPortal/alerts");

const io = new Server(0), calls = new Map(), app = { get: (k) => ({ io, directRoomSockets: calls })[k] };
const url = `http://127.0.0.1:${io.httpServer.address().port}`;
let api, A, B, admin, models, n = 0;
const open = [];
const wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));

// A page that listens. `heard` is the list of its alerts, `error` the reason when it was refused.
async function page(auth, path = NAMESPACE) {
  const socket = connect(url + path, { auth, forceNew: true, reconnection: false, transports: ["websocket"] }), x = { socket, heard: [] };
  open.push(socket);
  socket.on(EVENT, (a) => x.heard.push(a));
  await new Promise((done) => { socket.on("connect", done); socket.on("connect_error", (e) => { x.error = e.message; done(); }); });
  return x;
}
before(async () => {
  Object.assign(process.env, { PARTNER_PORTAL_V2: "true", PARTNER_PORTAL_VIDEO: "true", PARTNER_PORTAL_ALERTS: "true" });
  io.on("connection", (s) => s.join(ADMIN_ALERTS_ROOM)); // server.js lets only a checked admin in here
  api = await startPartnerApi({ shared: { io, directRoomSockets: calls } });
  models = { PartnerCase: require("../models/PartnerCase"), Session: require("../models/Session"), Partner: require("../models/Partner"), User: require("../models/User"), Room: require("../models/DirectVideoRoom") };
  A = await api.company("AAA"); B = await api.company("BBB");
  admin = await api.staff("admin");
});
after(async () => { open.forEach((s) => s.disconnect()); await io.close(); await api.stop(); });
beforeEach(() => { process.env.PARTNER_PORTAL_ALERTS = "true"; calls.clear(); });

const call = (side, path, body, who = A) => api.call("POST", `${side === "team" ? "/api/admin/partner-cases" : "/api/partner"}/portal/cases${path}`, { token: side === "team" ? admin : who.token, body });
const ok = async (side, id, action, data) => { const r = await call(side, `/${id}/act`, { action, data }); assert.equal(r.status, 200, `${action}: ${r.text}`); return r.body; };
const add = async (side = "partner") => { const r = await call(side, "", { requestId: `alert-request-0000${n += 1}`, ...(side === "team" ? { partner: String(A.partner._id) } : {}), name: "Asha Patel", service: "teleconsultation", problem: "High fever", urgency: "routine", country: "IN", state: "Goa", zone: "Asia/Kolkata", files: [] }); assert.equal(r.status, 201, r.text); return r.body; };
const offer = (extra) => ({ doctor: "Dr. Typed Name", at: Date.now() + 36e5, fee: 9100, cost: 0, share: [], ...extra });
const types = (x) => x.heard.map((a) => a.type);

test("nothing exists while the switch is off, and the wake address makes it without a login", async () => {
  process.env.PARTNER_PORTAL_ALERTS = "yes";
  assert.equal((await api.call("GET", "/api/partner/alerts")).status, 404);
  assert.equal("alerts" in (await api.call("GET", "/api/partner/portal/config", { token: A.token })).body, false);
  assert.equal((await page({ token: A.token })).error, "Invalid namespace");
  process.env.PARTNER_PORTAL_ALERTS = "true";
  const woke = await api.call("GET", "/api/partner/alerts");
  assert.deepEqual([woke.status, woke.text], [204, ""]);
  assert.equal((await page({ token: A.token })).error, undefined);
  assert.equal((await api.call("GET", "/api/partner/portal/config", { token: A.token })).body.alerts, true);
});

test("each step is heard by the right side only, and never by another company", async () => {
  startAlerts(app);
  const a = await page({ token: A.token }), a2 = await page({ token: A.token }), b = await page({ token: B.token }), team = await page({}, "/");
  const c = await add();
  const o = (await ok("team", c.id, "offer", offer())).offer;
  await ok("team", c.id, "offer", offer({ at: o.at })); // pressed twice
  await ok("partner", c.id, "approve", { offer: o.id, limit: 10000 });
  await ok("team", c.id, "offer", offer({ at: o.at, fee: 9500 })); // still inside the approval
  await ok("team", c.id, "open", {}); // booked without a link: no "link is ready"
  await wait();
  assert.deepEqual(types(a), ["price", "doctor"]);
  await ok("team", c.id, "link", { videoLink: "https://video.example/one" });
  await ok("team", c.id, "link", { videoLink: "https://video.example/one" });
  await ok("team", c.id, "link", { videoLink: "https://video.example/two" });
  await ok("team", c.id, "start");
  await ok("team", c.id, "finish");
  await add("team"); // a case that our team adds
  await wait();
  assert.deepEqual(types(a), ["price", "doctor", "link", "link", "finished"]);
  assert.deepEqual(a2.heard, a.heard); // the same event id in every tab, so it is spoken once
  assert.deepEqual(types(team), ["new"]);
  assert.deepEqual(b.heard, []);
  for (const x of [...a.heard, ...team.heard]) { assert.deepEqual(Object.keys(x).sort(), ["caseId", "id", "no", "type"]); assert.equal(x.caseId, c.id); assert.equal(x.no, c.no); }
  assert.equal(new Set(a.heard.map((x) => x.id)).size, a.heard.length);
});

test("who may listen: a good login of an active company, and only for the account that the page shows", async () => {
  startAlerts(app);
  for (const auth of [{}, { token: "x" }, { token: admin }, { token: A.token, account: String(B.user._id) }]) assert.equal((await page(auth)).error, "forbidden");
  const W = await api.company("WWW", { kind: "white-label" });
  assert.equal((await page({ token: W.token })).error, "forbidden");
  const C = await api.company("CCC"), c = await page({ token: C.token }), D = await api.company("DDD"), d = await page({ token: D.token }), a = await page({ token: A.token, account: String(A.user._id) });
  const used = (x) => models.Session.findOne({ userId: String(x.user._id) }).lean().then((s) => +s.lastActivityAt);
  const before = await used(A);
  // One logs out, the other company is switched off: both connections end. Listening is not activity.
  await models.Session.updateOne({ userId: String(C.user._id) }, { revokedAt: new Date() });
  await models.Partner.updateOne({ _id: D.partner._id }, { status: "inactive" });
  await _internals.checkAll(io.of(NAMESPACE));
  await wait();
  assert.deepEqual([c, d, a].map((x) => x.socket.connected), [false, false, true]);
  assert.equal(await used(A), before);
  for (const x of [C, D]) assert.equal((await page({ token: x.token })).error, "forbidden");
  await models.Session.updateOne({ userId: String(A.user._id) }, { lastActivityAt: new Date(Date.now() - 31 * 60e3) });
  assert.equal((await page({ token: A.token })).error, "forbidden");
  await models.Session.updateOne({ userId: String(A.user._id) }, { lastActivityAt: new Date() });
});

test("the call: once per visit, for that partner and the admins, and no database before two people are there", async () => {
  startAlerts(app);
  const a = await page({ token: A.token }), b = await page({ token: B.token }), team = await page({}, "/");
  const booked = async (room) => {
    const c = await add(), o = (await ok("team", c.id, "offer", offer())).offer;
    await ok("partner", c.id, "approve", { offer: o.id, limit: 9100 });
    await ok("team", c.id, "open", {});
    await models.PartnerCase.updateOne({ _id: c.id }, { $set: { "portal.rooms": [{ roomId: room, at: new Date(), by: "x" }] } });
    return c;
  };
  const one = await booked("a".repeat(32)), two = await booked("b".repeat(32));
  await wait(); a.heard.length = 0; team.heard.length = 0;
  const later = new Map(), find = models.PartnerCase.findOne;
  let reads = 0;
  models.PartnerCase.findOne = function (...x) { reads += 1; return find.apply(this, x); };
  const enter = (id, room, role, guestId) => calls.set(id, { roomId: room.repeat(32), role, guestId });
  enter("s1", "a", "doctor", "g1"); enter("s2", "a", "patient", "g1"); // one browser with both PINs
  enter("s3", "b", "patient", "g9");
  await _internals.lookAtRooms(app, later);
  assert.equal(reads, 0);
  enter("s2", "a", "patient", "g2");
  await Promise.all([_internals.lookAtRooms(app, later), _internals.lookAtRooms(app, new Map())]); // also a second look at the same moment
  await _internals.lookAtRooms(app, later);
  calls.delete("s2"); await _internals.lookAtRooms(app, later);
  enter("s2", "a", "patient", "g2"); await _internals.lookAtRooms(app, later); // came back
  models.PartnerCase.findOne = find;
  await wait();
  assert.deepEqual([types(a), types(team), b.heard], [["call"], ["call"], []]);
  assert.equal(a.heard[0].caseId, one.id);
  assert.equal((await call("team", `/${one.id}/act`, { action: "note", data: { text: "x" } })).body.stage, "live");
  // Our team pressed "start" before both were there: the partner still hears it when they are.
  await ok("team", two.id, "start");
  enter("s4", "b", "doctor", "g8");
  await _internals.lookAtRooms(app, later);
  await wait();
  assert.deepEqual([types(a), types(team)], [["call", "call"], ["call", "call"]]);
  assert.equal(a.heard[1].caseId, two.id);
});

test("a broken Socket.IO does not stop a case", async () => {
  const of = io.of;
  io.of = () => { throw new Error("down"); };
  try { await ok("team", (await add()).id, "offer", offer()); await wait(50); } finally { io.of = of; }
});
