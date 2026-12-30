// Loading, listing, creating and changing partner cases for the new dashboard.
const mongoose = require("mongoose");
const PartnerCase = require("../../models/PartnerCase");
const Partner = require("../../models/Partner");
const ManualInvoice = require("../../models/ManualInvoice");
const Enrollment = require("../../models/Enrollment");
const Doctor = require("../../models/Doctor");
const { cleanText } = require("../../utils/partnerCaseHelpers");
const { generatePartnerCaseNumber } = require("../../utils/idSequence");
const { belongsToCase } = require("../../utils/partnerCaseFiles");
const { FlowError, bad, wrongStep, applyAction, sawPinsBefore, stageOf, todo, isOver, TO_BILL, filesFrom, cleanLines, oldHistory } = require("./flow");
const { planDoctorEmails, sendDoctorEmails } = require("../../utils/partnerCaseDoctorEmail");
const { planOfferEmail, sendOfferEmail } = require("../../utils/partnerCaseOfferEmail");
const { rowView, caseView, docId, docsFor } = require("./view");
const { isService, kindOf, serviceName } = require("./services");
const { NO_NAME, READ, WRONG } = require("./patient");
const videoRooms = require("./videoRooms");
const { countryName, validZone, dayAndTime } = require("./places");

const PARTNER_FIELDS = "companyName status billingCurrency contactPersonName contactEmail address country kind whiteLabel.enabled";
const INVOICE_FIELDS = "invoiceNumber amountCents currency status dueDate paidAt paymentLink createdAt updatedAt";
const NOT_WHITE_LABEL = { source: { $ne: "white-label" } };
const notFound = () => new FlowError(404, "not_found", "We cannot find this case.");

// `who` is { side: "partner" | "team", partnerId, id, name, role }. A partner only ever reaches its own company's cases.
const scopeOf = (who) => (who.side === "team" ? {} : { partner: who.partnerId, ...NOT_WHITE_LABEL });

async function load(who, id) {
  if (!mongoose.isValidObjectId(id)) throw notFound();
  const doc = await PartnerCase.findOne({ _id: id, ...scopeOf(who) });
  if (!doc) throw notFound();
  if (doc.source === "white-label") throw new FlowError(409, "white_label_case", "This is a white label booking. Use its own page.");
  return doc;
}
async function around(doc) {
  const [partner, invoice, assigned] = await Promise.all([
    Partner.findById(doc.partner).select(PARTNER_FIELDS).lean(),
    doc.invoice ? ManualInvoice.findById(doc.invoice).select(INVOICE_FIELDS).lean() : null,
    doc.assignedDoctor && !doc.portal?.offer ? Doctor.findById(doc.assignedDoctor).select("name").lean() : null,
  ]);
  const rooms = videoRooms.hasVideo(doc) ? await videoRooms.roomsOf(videoRooms.roomIds(doc.portal)) : null;
  return { partner, invoice, assigned, rooms };
}
async function viewOf(who, doc) {
  const { partner, invoice, assigned, rooms } = await around(doc);
  const c = doc.toObject();
  return caseView({ ...c, assignedDoctor: assigned }, who.side, { partner, invoice, rooms });
}
async function getCase(who, id, app) {
  let doc = await load(who, id);
  if (await startVisits([doc], app)) doc = await load(who, id);
  return viewOf(who, doc);
}

// Saves only if nobody changed the case since it was read. `updatedAt` also covers the old pages.
async function saveIfUnchanged(doc, before) {
  doc.$where = { status: before.status, updatedAt: before.updatedAt, "portal.rev": before.rev };
  try {
    await doc.save();
    return true;
  } catch (err) {
    if (err instanceof mongoose.Error.DocumentNotFoundError || err instanceof mongoose.Error.VersionError) return false;
    throw err;
  }
}
const markOf = (doc) => ({ status: doc.status, updatedAt: doc.updatedAt ?? null, rev: doc.portal?.rev ?? null });

// Reads, changes and saves a case. When somebody else saved in between, it reads again and checks the rules again, so a
// second press (or a second person) meets the new step and is refused.
async function change(who, id, run) {
  for (let tries = 0; tries < 6; tries += 1) {
    const doc = await load(who, id), before = markOf(doc);
    const x = await around(doc);
    await run(doc, x);
    if (await saveIfUnchanged(doc, before)) return doc;
  }
  throw new FlowError(409, "busy", "Somebody else is changing this case. Please try again.");
}

// Booked video visits start by themselves when the doctor and the patient were in the room of the case together. True when
// one of these cases has changed and must be read again. Whatever goes wrong here, the page opens as it is.
const SYSTEM = { side: "team", name: "", role: "system" };
async function startVisits(list, app) {
  let changed = false;
  const failed = (err) => console.error("[partner-portal] start failed:", err?.name, err?.code || "");
  try {
    const roomOf = (c) => videoRooms.currentRoom(c.portal)?.roomId;
    const booked = new Map(list.filter((c) => stageOf(c) === "ready" && videoRooms.hasVideo(c) && roomOf(c)).map((c) => [roomOf(c), c._id]));
    if (!booked.size) return false;
    for (const [roomId, at] of await videoRooms.bothIn([...booked.keys()], app)) {
      try {
        await change(SYSTEM, booked.get(roomId), (d, { partner, invoice }) => {
          if (roomOf(d) !== roomId) throw wrongStep(); // the link was changed just now
          applyAction({ doc: d, invoice, partner, side: "team", me: SYSTEM, action: "start", docId, at });
        });
      } catch (err) {
        if (!(err instanceof FlowError)) failed(err); // a FlowError: another page was faster
      }
      changed = true;
    }
  } catch (err) {
    failed(err);
  }
  return changed;
}

// What open dashboards hear about an action (alerts.js). `was` is linkAndOffer from before it.
const linkAndOffer = (d) => ({ offer: d.portal?.offer?.id, link: videoRooms.currentRoom(d.portal)?.roomId || d.videoLink || "" });
function newsOf(was, doc, action) {
  const is = linkAndOffer(doc), news = [];
  if (action === "offer" && is.offer !== was.offer) news.push(doc.portal.stage === "approved" ? "doctor" : "price");
  if (is.link && is.link !== was.link) news.push("link");
  if (action === "finish") news.push("finished");
  return news;
}

async function act(who, id, action, data) {
  const doctor = who.side === "team" && action === "offer" && data?.doctorId ? await approvedDoctor(data.doctorId) : null;
  let mails = [], offerMail = null, was;
  const doc = await change(who, id, (d, { partner, invoice }) => {
    was = linkAndOffer(d);
    const before = was.offer;
    applyAction({ doc: d, invoice, partner, side: who.side, me: who, action, data, doctor, docId });
    mails = planDoctorEmails(d, action, { before, doctor });
    offerMail = planOfferEmail(d, action, { before });
  });
  if (mails.length) void sendDoctorEmails(doc.toObject(), mails);
  if (offerMail) void sendOfferEmail(doc.toObject(), offerMail);
  return { doc, view: await viewOf(who, doc), news: newsOf(was, doc, action) };
}

/* ── Video rooms. What a room is and says is in videoRooms.js ── */
const videoOff = () => new FlowError(404, "video_off", "Video links are switched off.");
const teamOnly = (who) => { if (who.side !== "team") throw new FlowError(403, "not_allowed", "You cannot do this."); };
const step = (who, id, action, data, first) => change(who, id, (d, { partner, invoice }) => { first?.(d); applyAction({ doc: d, invoice, partner, side: who.side, me: who, action, data, docId, internal: true }); });

// Team: "room" puts a room that the Direct Video API made on the case, "roomClosed" and "roomLonger" write down what the
// admin just did with it there.
async function roomAct(who, id, action, data) {
  teamOnly(who);
  if (!videoRooms.videoEnabled()) throw videoOff();
  const roomId = String(data?.roomId || ""), doc = await load(who, id), p = doc.portal;
  if (!/^[a-f0-9]{16,128}$/i.test(roomId)) throw bad("Please make the video link again.");
  const mine = videoRooms.roomIds(p).includes(roomId);
  if (action === "room" && videoRooms.currentRoom(p)?.roomId !== roomId) {
    const no = await videoRooms.whyNot(roomId, who.id, p?.offer?.at);
    if (no) throw new FlowError(409, "room", no);
    if (await PartnerCase.exists({ "portal.rooms.roomId": roomId, _id: { $ne: doc._id } })) throw new FlowError(409, "room", "This video link belongs to another case. Please make a new one.");
  }
  if (action !== "room") {
    const state = mine && (await videoRooms.roomsOf([roomId])).get(roomId).state;
    if (state !== (action === "roomClosed" ? "closed" : "open")) throw wrongStep();
  }
  try {
    let was;
    const saved = await step(who, id, action, { roomId, instead: data?.instead }, (d) => { was = linkAndOffer(d); });
    return { doc: saved, view: await viewOf(who, saved), news: newsOf(was, saved, action) };
  } catch (err) {
    if (err?.code === 11000) throw new FlowError(409, "room", "This video link belongs to another case. Please make a new one.");
    throw err;
  }
}

// The link and the PIN that this side may have, read now and never saved. Who opened them is written down first.
async function pinsFor(who, id) {
  if (!videoRooms.videoEnabled()) throw videoOff();
  const ended = () => new FlowError(409, "room", "This video link is not open any more.");
  const doc = await load(who, id), room = videoRooms.currentRoom(doc.portal);
  if (!room || !(await videoRooms.pinsOf(room.roomId))) throw ended();
  // Nothing to write when this person already opened them and the visit is still on.
  const known = sawPinsBefore(doc.portal, who.id) && ["ready", "live"].includes(stageOf(doc));
  const saved = known ? doc : await step(who, id, "sawPins"), now = videoRooms.currentRoom(saved.portal), pins = now && (await videoRooms.pinsOf(now.roomId));
  if (!pins) throw ended();
  const out = { link: videoRooms.linkOf(now.roomId), patient: pins.patient };
  if (who.side === "team") out.doctor = pins.doctor;
  return out;
}

// Team: { caseId: { doctor, patient } }, who is in the room now. A case is left out when that cannot be told.
async function liveIn(who, app, ids) {
  teamOnly(who);
  if (!videoRooms.videoEnabled()) throw videoOff();
  const wanted = (Array.isArray(ids) ? ids : []).filter((x) => mongoose.isValidObjectId(x)).slice(0, 1000);
  const found = await PartnerCase.find({ _id: { $in: wanted }, ...NOT_WHITE_LABEL }).select("portal.rooms").lean();
  return Object.fromEntries(found.map((c) => { const room = videoRooms.currentRoom(c.portal); return [String(c._id), room ? videoRooms.whoIsIn(app, room.roomId) : null]; }).filter(([, x]) => x));
}

// Team: every video visit that needs a link or has one, and old links that are still open.
async function listLinks(who, { skip = 0, limit = 20 } = {}, app) {
  teamOnly(who);
  if (!videoRooms.videoEnabled()) throw videoOff();
  const all = await readRows(who, { serviceType: { $nin: ["house-call", "in-clinic"] }, $or: [{ status: { $in: ["assigned", "in-progress"] } }, { "portal.rooms.roomId": { $type: "string" } }] }, app);
  const now = Date.now(), going = (r) => ["ready", "live"].includes(r.stage);
  // First what needs a person: links that do not work, old links to close, links to make. Then the next visit.
  const rank = (r) => (r.todo?.id === "spare" ? 0 : r.video.old.length ? 1 : r.todo?.id === "room" ? 2 : going(r) ? 3 : 4);
  const when = (r) => r.offer?.at || 0;
  const list = all.filter((r) => r.video && (going(r) || r.video.old.length || r.video.room))
    .sort((x, y) => rank(x) - rank(y) || (rank(x) === 4 ? when(y) - when(x) : (when(x) || now) - (when(y) || now)) || (x.id < y.id ? 1 : -1));
  return { items: list.slice(skip, skip + limit), total: list.length };
}

/* ── Doctors and companies ── */
async function approvedDoctor(id) {
  if (!mongoose.isValidObjectId(id)) throw bad("Choose the doctor.");
  const e = await Enrollment.findOne({ doctorId: id, approvalStatus: "approved" }).select("doctorId specialization languagesKnown email").populate("doctorId", "name email accountDisabled").lean();
  if (!e?.doctorId || e.doctorId.accountDisabled) throw bad("This doctor is not available. Choose another one.");
  return { _id: e.doctorId._id, name: e.doctorId.name, email: e.email || e.doctorId.email || "", field: e.specialization || "Doctor", languages: (e.languagesKnown || []).filter(Boolean) };
}
async function listPartners() {
  const all = await Partner.find({ $and: [{ status: "active" }, Partner.STANDARD_FILTER] }).select("companyName billingCurrency").sort({ companyName: 1 }).lean();
  return all.map((p) => ({ id: String(p._id), name: p.companyName, currency: String(p.billingCurrency || "usd").toLowerCase() }));
}

/* ── List ── */
const noBill = (r) => r.stage === "billed" && !r.bill;
const finished = (r) => isOver(r.stage) || noBill(r);
const saidIt = (r) => r.payment?.state === "said"; // it waits for our team, not for the partner
const linkWorks = (r) => !r.video?.room || r.video.room.state === "open"; // a pasted link is always taken as working
// The blue button of a partner's row: something to do, a link to send, or a bill to look at.
const partnerMain = (r) => Boolean(r.todo) || (r.stage === "ready" && Boolean(r.link) && !r.linkSent && linkWorks(r)) || (r.stage === "live" && Boolean(r.video?.changed) && Boolean(r.link) && linkWorks(r)) || (r.stage === "billed" && Boolean(r.bill) && !saidIt(r));
const TABS = {
  partner: { all: () => true, mine: partnerMain, open: (r) => !finished(r), done: finished },
  team: {
    mine: (r) => Boolean(r.todo),
    wait: (r) => r.stage === "offer" || (r.stage === "billed" && Boolean(r.bill) && !saidIt(r)) || (TO_BILL.includes(r.stage) && r.more?.state === "asked"),
    visit: (r) => ["ready", "live"].includes(r.stage),
    done: finished,
    all: () => true,
  },
};
const ROW_FIELDS = {
  caseNumber: 1, partner: 1, serviceType: 1, urgency: 1, status: 1, createdAt: 1, patient: 1, location: 1, videoLink: 1, invoice: 1, assignedDoctor: 1,
  // Only the end of the chat and history is needed to know who waits for whom.
  messages: { $slice: ["$messages", -8] }, statusHistory: { $slice: ["$statusHistory", -1] },
  portal: { stage: 1, ref: 1, email: 1, countryCode: 1, zone: 1, offer: 1, gop: 1, more: 1, payment: 1, rooms: 1, relinkAt: 1, linkSent: 1, spareAskedAt: 1, sentBack: 1, draft: { at: 1 }, report: { found: { $literal: "" }, seen: 1, sentAt: 1 }, log: { $slice: [{ $ifNull: ["$portal.log", []] }, -1] } },
};

// One small read per case, for the lists.
async function readRows(who, more, app) {
  const match = who.side === "team" ? { ...NOT_WHITE_LABEL } : { partner: new mongoose.Types.ObjectId(String(who.partnerId)), ...NOT_WHITE_LABEL };
  // An aggregate: a slow find() would write the search words, which can be a patient's name, to the server log.
  const read = () => PartnerCase.aggregate([{ $match: { ...match, ...more } }, { $project: ROW_FIELDS }]);
  let found = await read();
  if (await startVisits(found, app)) found = await read();
  const [partners, invoices, doctors, rooms] = await Promise.all([
    byId(Partner, found.map((c) => c.partner), "companyName billingCurrency"),
    byId(ManualInvoice, found.map((c) => c.invoice), INVOICE_FIELDS),
    byId(Doctor, found.map((c) => (c.portal?.offer ? null : c.assignedDoctor)), "name"),
    videoRooms.roomsOf(found.filter(videoRooms.hasVideo).flatMap((c) => videoRooms.roomIds(c.portal))),
  ]);
  return found.map((raw) => {
    const c = { ...raw, assignedDoctor: doctors.get(String(raw.assignedDoctor)) || null };
    // $project turns an old case's missing portal into empty parts.
    if (!c.portal?.stage) c.portal = undefined;
    else if (!c.portal.report?.sentAt) c.portal.report = undefined;
    return rowView(c, who.side, { partner: partners.get(String(c.partner)), invoice: invoices.get(String(c.invoice)), rooms });
  });
}

// The rules for "to do" are in flow.js only, so the tabs, their numbers and the order are worked out here in the server
// from one small read per case instead of being written a second time as a database query.
async function listCases(who, { tab, q, skip = 0, limit = 30 } = {}, app) {
  const rows = await readRows(who, {}, app);

  const words = cleanText(q, 80).toLowerCase().split(/\s+/).filter(Boolean);
  const text = (r) => `${r.patient.name || NO_NAME} ${r.no} ${r.ref} ${r.problem} ${r.place.city} ${r.place.state} ${r.place.country} ${serviceName(r.service)} ${who.side === "team" ? r.partner : ""}`.toLowerCase();
  const base = words.length ? rows.filter((r) => { const t = text(r); return words.every((w) => t.includes(w)); }) : rows;

  const tabs = TABS[who.side], name = Object.hasOwn(tabs, tab) ? tab : Object.keys(tabs)[0];
  const team = who.side === "team";
  // The team sees the newest case first. Above that only: open emergency cases that need them, video links that do not work, and old ones to close.
  const onTop = (r) => ["spare", "close"].includes(r.todo?.id) || (r.urgency === "emergency" && Boolean(r.todo) && !finished(r));
  const rank = (r) => (team ? Number(!onTop(r)) : partnerMain(r) ? 0 : finished(r) ? 2 : 1);
  const list = base.filter(tabs[name]).sort((x, y) => rank(x) - rank(y) || y.at - x.at || (x.id < y.id ? 1 : -1));
  return {
    items: list.slice(skip, skip + limit),
    total: list.length,
    counts: Object.fromEntries(Object.entries(tabs).map(([key, f]) => [key, base.filter(f).length])),
    any: rows.length > 0,
  };
}
async function byId(Model, ids, fields) {
  const wanted = [...new Set(ids.filter(Boolean).map(String))];
  const found = wanted.length ? await Model.find({ _id: { $in: wanted } }).select(fields).lean() : [];
  return new Map(found.map((x) => [String(x._id), x]));
}

/* ── A new case ── */
function readForm(d, { side, partner, at }) {
  const who = {};
  for (const k of Object.keys(READ)) {
    who[k] = READ[k](d[k], at);
    if (who[k] === null) throw bad(WRONG[k]);
  }
  const { name, gender, dob, phone, email } = who;
  // A new line becomes a space: cleanText would join the two words.
  const problem = cleanText(String(d.problem ?? "").replace(/\s+/g, " "), 1000).replace(/[.\s]+$/, ""), address = cleanText(d.address, 160), city = cleanText(d.city, 60);
  const code = String(d.country || ""), country = countryName(code);
  if (!isService(d.service)) throw bad("Choose the kind of visit.");
  if (problem.length < 3) throw bad("Say what is wrong, in a few words.");
  if (!["routine", "urgent", "emergency"].includes(d.urgency)) throw bad("Choose how urgent it is.");
  if (!country) throw bad("Choose the country.");
  if (!validZone(d.zone)) throw bad("Choose the time zone.");
  const kind = kindOf(d.service), want = d.at ? new Date(Number(d.at)) : null;
  if (kind !== "video" && !city) throw bad("Choose or type the city.");
  if (kind === "house" && address.length < 5) throw bad("The doctor needs the hotel or street.");
  if (want && !(want > at)) throw bad("Choose a day and time that is still to come.");
  const wish = want ? dayAndTime(want, d.zone) : { day: "", time: "" };
  const phoneCountry = phone && countryName(String(d.phoneCountry || "")) ? d.phoneCountry : "";
  return {
    serviceType: d.service,
    urgency: d.urgency,
    preferredDate: wish.day,
    preferredTime: wish.time,
    patient: { name: name || NO_NAME, dob, gender, phone, language: cleanText(d.language, 60), policyId: cleanText(d.policy, 60), complaint: problem },
    // A video visit needs the country and state, but no city or address.
    location: { country, state: cleanText(d.state, 200), city: kind === "video" ? "" : city, pharmacyAddress: cleanText(d.pharmacy, 200), address: kind === "video" ? "" : address },
    files: filesFrom(d.files || [], { side, partner }),
    note: cleanLines(d.note, 1000),
    portal: { ref: cleanText(d.ref, 60), email, countryCode: code, phoneCountry, zone: d.zone, wantAt: want || undefined },
  };
}

// Returns { doc, view, created }. The same `requestId` again returns the case that already exists.
async function createCase(who, data = {}) {
  const team = who.side === "team", at = new Date();
  const requestId = String(data.requestId || "");
  if (!/^[\w-]{16,64}$/.test(requestId)) throw bad("Please open the form again.");
  const partnerId = team ? data.partner : who.partnerId;
  const partner = mongoose.isValidObjectId(partnerId) ? await Partner.findOne({ $and: [{ _id: partnerId, status: "active" }, Partner.STANDARD_FILTER] }).select(PARTNER_FIELDS).lean() : null;
  if (!partner) throw bad("Choose the partner.");
  const again = () => PartnerCase.findOne({ partner: partner._id, "portal.requestId": requestId });

  let doc = await again();
  if (doc) return { doc, view: await viewOf(who, doc), created: false };

  const { files, note, portal, ...fields } = readForm(data, { side: who.side, partner, at });
  try {
    doc = await PartnerCase.create({
      ...fields,
      caseNumber: await generatePartnerCaseNumber(),
      partner: partner._id,
      submittedBy: who.id,
      status: "submitted",
      statusHistory: [{ status: "submitted", at, byId: who.id, byName: who.name, byRole: team ? who.role : "partner" }],
      messages: [{ body: "Case submitted.", authorRole: "system", createdAt: at }, ...(note ? [{ body: note, authorId: who.id, authorName: who.name, authorRole: team ? "admin" : "partner", createdAt: at }] : [])],
      // What the partner sent (or may see) is shown on the old pages too.
      attachments: files.map(({ key, name, type, size }) => ({ key, name, type, size })),
      portal: {
        ...portal, requestId, stage: "sent", rev: 1, ...(team ? { addedByTeam: true } : {}),
        docs: files.map((f) => ({ ...f, kind: "other", by: who.name, side: who.side, at, see: ["partner"] })),
        log: [{ at, who: who.name, byId: who.id, side: who.side, action: "new", text: team ? "Added this case" : "Sent the case", team: false }],
      },
    });
  } catch (err) {
    if (err?.code !== 11000 || !(doc = await again())) throw err; // two presses at the same moment
    return { doc, view: await viewOf(who, doc), created: false };
  }
  return { doc, view: await viewOf(who, doc), created: true };
}

// The storage key of a file on this case, if this person may open it.
async function fileOf(who, id, fileId) {
  const doc = await load(who, id);
  const hit = docsFor(doc.toObject(), who.side).find((d) => docId(d.key) === fileId);
  if (!hit || !(await belongsToCase(doc, hit.key))) throw new FlowError(404, "not_found", "We cannot find this document.");
  return { key: hit.key, name: hit.name };
}

module.exports = { getCase, act, startVisits, listCases, createCase, fileOf, listPartners, roomAct, pinsFor, liveIn, listLinks, change, load, around, viewOf, stageOf, todo, oldHistory, INVOICE_FIELDS, PARTNER_FIELDS };
