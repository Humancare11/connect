// News for open dashboards, over our Socket.IO: a new case, a doctor, the video link, the call, the end of a visit.
// The pages speak it and show it (frontend: pages/partnerPortal/alerts.js).
//
//   Admins    are in the room of services/admin/adminAlertEvents.js, on the connection they already have.
//   Partners  have their own namespace. The login and the company are checked when a page connects and again every half
//             minute, and a page only ever joins the room of its own company.
//
// An alert is only { type, id, caseId, no }. Nothing here throws or is waited for, so it cannot stop or slow a case or a
// call. Not over HTTP, because every request with a login counts as activity and would stop the automatic logout.
//
// Switch: PARTNER_PORTAL_ALERTS. OFF unless it is exactly true.
const { randomBytes } = require("node:crypto");
const jwt = require("jsonwebtoken");
const Partner = require("../../models/Partner");
const PartnerCase = require("../../models/PartnerCase");
const RevokedToken = require("../../models/RevokedToken");
const Session = require("../../models/Session");
const User = require("../../models/User");
const { INACTIVITY_TIMEOUT_MS } = require("../../middleware/verifyToken");
const { ADMIN_ALERTS_ROOM } = require("../admin/adminAlertEvents");
const { isWhiteLabelPartner } = require("../whiteLabel/partnerConfig");
const { startVisits } = require("./cases");
const { stageOf } = require("./flow");
const { currentRoom } = require("./videoRooms");
const { alertsEnabled, videoEnabled } = require("./switches");

const NAMESPACE = "/partner-alerts", EVENT = "partner-case-alert";
const LOOK_MS = 4000, CHECK_MS = 30000, AGAIN_MS = 30000;
const TO = { new: ["team"], price: ["partner"], doctor: ["partner"], link: ["partner"], call: ["partner", "team"], finished: ["partner"] };
const companyRoom = (id) => `company:${id}`;
const failed = (what, err) => console.error(`[partner-alerts] ${what} failed:`, err?.name, err?.code || "");

/* ── Sending ── */
// `types` are the names in TO.
function tell(app, doc, types) {
  try {
    const io = app?.get?.("io");
    if (!types?.length || !io || !alertsEnabled() || doc.source === "white-label") return;
    for (const type of types) {
      const alert = { type, id: randomBytes(8).toString("hex"), caseId: String(doc._id), no: doc.caseNumber }, company = companyRoom(doc.partner);
      setImmediate(() => {
        try {
          if (TO[type].includes("team")) io.to(ADMIN_ALERTS_ROOM).emit(EVENT, alert);
          if (TO[type].includes("partner")) io.of(NAMESPACE).to(company).emit(EVENT, alert);
        } catch (err) { failed("sending", err); }
      });
    }
  } catch (err) { failed("sending", err); }
}

/* ── Who may listen ── */
// The login is still good and its company is active: { sid, id, partnerId }, or null. It only reads, so listening is not
// activity. The same rules as verifyPartnerToken and attachPartnerCompany.
async function stillGood({ sid, id }) {
  const [session, revoked, user] = await Promise.all([
    Session.findById(sid).select("userId role revokedAt expiresAt lastActivityAt").lean(),
    RevokedToken.exists({ sessionId: String(sid), userId: String(id) }),
    User.findById(id).select("role partner accountDisabled").lean(),
  ]);
  const now = Date.now();
  if (!session || revoked || session.revokedAt || session.role !== "partner" || session.userId !== String(id)) return null;
  if (session.expiresAt <= now || now - session.lastActivityAt > INACTIVITY_TIMEOUT_MS) return null;
  if (!user?.partner || user.role !== "partner" || user.accountDisabled) return null;
  const company = await Partner.findById(user.partner).select("status kind whiteLabel").lean();
  return company?.status === "active" && !isWhiteLabelPartner(company) ? { sid: String(sid), id: String(id), partnerId: String(user.partner) } : null;
}

const cookie = (header, name) => { const hit = String(header || "").split(";").map((x) => x.trim()).find((x) => x.startsWith(`${name}=`)); try { return hit && decodeURIComponent(hit.slice(name.length + 1)); } catch { return ""; } };
// The page's own token first, then the cookies. The long one also counts: after a restart of the server the short one is
// often too old. `account` is who the page shows, so a page never listens for another login in the same browser.
async function whoIs({ auth = {}, headers = {} }) {
  const account = String(auth.account || "");
  for (const token of [auth.token, cookie(headers.cookie, "partnerToken"), cookie(headers.cookie, "partnerRefreshToken")]) {
    let t = null;
    try { t = token && jwt.verify(String(token), process.env.JWT_SECRET); } catch { /* too old or not ours */ }
    if (!t || t.role !== "partner" || !t.sid || !t.id || (account && account !== String(t.id))) continue;
    const who = await stillGood(t);
    if (who) return who;
  }
  return null;
}

async function checkAll(ns) {
  for (const socket of [...ns.sockets.values()]) {
    try {
      const who = await stillGood(socket.data.who);
      if (who?.partnerId !== socket.data.who.partnerId) socket.disconnect(true);
    } catch (err) { failed("checking a login", err); } // the next round tries again
  }
}

/* ── "The video call has started" ── */
// True when nothing more has to be done for this room.
async function callStarted(app, roomId) {
  const read = () => PartnerCase.findOne({ "portal.rooms.roomId": roomId, source: { $ne: "white-label" } }).select("caseNumber partner status serviceType source portal.stage portal.offer portal.rooms").lean();
  let doc = await read();
  if (!doc || currentRoom(doc.portal)?.roomId !== roomId) return false;
  if (stageOf(doc) === "ready" && await startVisits([doc], app)) doc = await read();
  if (!doc || stageOf(doc) !== "live") return false;
  // Whoever writes it down first tells everybody: once per visit, also after a restart or when somebody comes back.
  const visit = doc.portal.offer?.id || "visit";
  const first = await PartnerCase.updateOne({ _id: doc._id, "portal.calledFor": { $ne: visit } }, { $set: { "portal.calledFor": visit } }, { timestamps: false });
  if (first.modifiedCount === 1) tell(app, doc, ["call"]);
  return true;
}

// Reads the list of the video calls. The database is only asked when a doctor and a patient, two different people, are in
// one room. `later` remembers when to ask again about a room.
async function lookAtRooms(app, later, now = Date.now()) {
  const sockets = app.get("directRoomSockets");
  if (!videoEnabled() || !(sockets instanceof Map)) return;
  const rooms = new Map();
  for (const s of sockets.values()) {
    if (!s?.roomId || !s.guestId || (s.role !== "doctor" && s.role !== "patient")) continue;
    const id = String(s.roomId), room = rooms.get(id) || rooms.set(id, { doctor: [], patient: [] }).get(id);
    room[s.role].push(s.guestId);
  }
  const both = new Set([...rooms].filter(([, r]) => r.doctor.some((d) => r.patient.some((p) => p !== d))).map(([id]) => id));
  for (const id of later.keys()) if (!both.has(id)) later.delete(id);
  for (const id of both) {
    if ((later.get(id) || 0) > now) continue;
    later.set(id, now + AGAIN_MS);
    try { if (await callStarted(app, id)) later.set(id, Infinity); } catch (err) { failed("looking at a room", err); }
  }
}

/* ── Start ── */
const running = new WeakSet();
const every = (ms, run) => { let busy = false; setInterval(async () => { if (busy) return; busy = true; try { await run(); } catch (err) { failed("a check", err); } busy = false; }, ms).unref(); };

// Makes the namespace once. The routes call it, because server.js makes `io` after it has loaded them. False when off.
function startAlerts(app) {
  try {
    const io = app.get("io");
    if (!alertsEnabled() || !io) return false;
    if (running.has(io)) return true;
    running.add(io);
    const ns = io.of(NAMESPACE);
    ns.use(async (socket, next) => {
      try {
        socket.data.who = await whoIs(socket.handshake);
        next(socket.data.who ? undefined : new Error("forbidden"));
      } catch (err) { failed("a login", err); next(new Error("try_again")); }
    });
    ns.on("connection", (socket) => socket.join(companyRoom(socket.data.who.partnerId)));
    const later = new Map();
    every(CHECK_MS, () => checkAll(ns));
    every(LOOK_MS, () => lookAtRooms(app, later));
    return true;
  } catch (err) { failed("the start", err); return false; }
}
const withAlerts = (req, res, next) => { startAlerts(req.app); next(); };

// GET /api/partner/alerts, without a login: after a restart of the server an open page asks for it, so that the namespace
// is there again. It says nothing and is not activity.
const wake = (req, res) => { res.set("Cache-Control", "no-store"); res.status(startAlerts(req.app) ? 204 : 404).end(); };

module.exports = { NAMESPACE, EVENT, tell, startAlerts, withAlerts, wake, _internals: { lookAtRooms, checkAll } };
