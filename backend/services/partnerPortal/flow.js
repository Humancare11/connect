// The life of a partner case, in one place: the steps, who may do what, and what each side has to do next.
//   sent -> offer -> approved -> ready -> live -> report -> check -> done -> billed -> paid      (or cancelled)
// The medical report is optional. "report" means: the visit is finished and no report is sent. The bill can go out from
// report, check or done, and a report can still be added, checked and sent when the case is billed or paid.
// The old `status` is kept in step, so the old pages keep working. Bills are in bills.js.
const { randomBytes } = require("node:crypto");
const { cleanText, cleanDate } = require("../../utils/partnerCaseHelpers");
const { ALLOWED_CURRENCIES, MAX_AMOUNT_CENTS } = require("../../utils/manualInvoiceValidation");
const { kindOf } = require("./services");
const { NO_NAME, nameOf, READ, WRONG } = require("./patient");
const { countryName, validZone } = require("./places");
const { hasVideo, madeFrom, currentRoom } = require("./videoRooms");

// An answer for the person who pressed the button. `msg` is shown as it is.
class FlowError extends Error {
  constructor(status, code, msg) {
    super(msg);
    this.status = status;
    this.code = code;
  }
}
const bad = (msg) => new FlowError(400, "invalid", msg);
const wrongStep = () => new FlowError(409, "wrong_step", "This case has changed since you opened it. Please check it again.");

const STATUS_OF = {
  sent: "submitted", offer: "submitted", approved: "assigned", ready: "assigned", live: "in-progress",
  report: "completed", check: "completed", done: "completed", billed: "invoiced", paid: "invoiced", cancelled: "cancelled",
};
// A case the old pages made or moved: the step that fits its status best.
const STAGE_OF_STATUS = { submitted: "sent", assigned: "ready", "in-progress": "live", completed: "done", invoiced: "billed", cancelled: "cancelled" };

// True when the new dashboard knows this case's step (and the old pages have not moved it since).
const isTracked = (c) => Boolean(c.portal?.stage) && STATUS_OF[c.portal.stage] === c.status;

// `invoice` is the case's ManualInvoice. It alone decides "paid", wherever it was marked.
function stageOf(c, invoice) {
  const stage = isTracked(c) ? c.portal.stage : STAGE_OF_STATUS[c.status] || "sent";
  return stage === "billed" || stage === "paid" ? (invoice?.status === "paid" ? "paid" : "billed") : stage;
}

const money = (cents, currency = "usd") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: String(currency || "usd").toUpperCase(), minimumFractionDigits: cents % 100 ? 2 : 0 }).format((cents || 0) / 100);

const dayText = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Like cleanText, but keeps line breaks.
const cleanLines = (value, max) =>
  // eslint-disable-next-line no-control-regex
  String(value ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ").trim().slice(0, max);

const wholeCents = (value, msg) => {
  if (!Number.isInteger(value) || value <= 0 || value > MAX_AMOUNT_CENTS) throw bad(msg);
  return value;
};

// We bill partners in US dollars, euros and pounds only.
function currencyOf(partner) {
  const currency = String(partner?.billingCurrency || "usd").toLowerCase();
  if (!ALLOWED_CURRENCIES.includes(currency)) {
    throw new FlowError(409, "currency", `${partner.companyName} is set to ${currency.toUpperCase()}. Partner bills can only be in USD, EUR or GBP. Ask a Super Admin to change the company's currency.`);
  }
  return currency;
}

// A bill is being made right now. After two minutes the server that was making it must have stopped.
const isBilling = (p, at = new Date()) => Boolean(p?.billing) && at - new Date(p.billing.at) < 12e4;

const chatOf = (c) => (c.messages || []).filter((m) => m.authorRole !== "system");
// After the visit and before the bill
const TO_BILL = ["report", "check", "done"];
const toCheck = (p) => Boolean(p?.draft?.at) && !p.sentBack; // a report that our team still has to check
const saidPaid = (p, stage) => stage === "billed" && p?.payment?.state === "said"; // our team has to look for the money
const isOver = (stage) => stage === "paid" || stage === "cancelled";

// The rooms of a case that were replaced but are still open: anybody who has the old link can still get in.
const oldOpen = (c, rooms) => (hasVideo(c) ? (c.portal?.rooms || []).filter((r) => r.old && rooms?.get(r.roomId)?.state === "open") : []);
// The visit is near and there is no video link that works.
function needsLink(c, stage, rooms, at = Date.now()) {
  const p = c.portal, room = currentRoom(p);
  if (!hasVideo(c) || !["ready", "live"].includes(stage) || !p?.offer || at < madeFrom(p.offer.at)) return false;
  return room ? rooms?.get(room.roomId)?.state !== "open" : !c.videoLink;
}

// What this side has to do next, or null. `rooms` is what videoRooms.roomsOf says about the rooms of the case.
function todo(c, side, stage, rooms) {
  const p = c.portal || {};
  if (side === "partner") {
    if (stage === "offer" && p.offer) return { id: "offer" };
    if (p.more?.state === "asked" && TO_BILL.includes(stage)) return { id: "more" };
    if (p.report && !p.report.seen) return { id: "report" };
    return null;
  }
  if (p.spareAskedAt && ["ready", "live"].includes(stage)) return { id: "spare" };
  if (oldOpen(c, rooms).length) return { id: "close" };
  if (needsLink(c, stage, rooms)) return { id: "room" };
  if (stage === "sent") return { id: "find" };
  if (stage === "approved") return { id: "open" };
  if (saidPaid(p, stage)) return { id: "payment" };
  if (toCheck(p) && stage !== "cancelled") return { id: "check" };
  // A note written on the form came with the case and needs no answer of its own.
  const last = chatOf(c).at(-1), asked = last?.authorRole === "partner" && new Date(last.createdAt) > new Date(c.createdAt);
  if (asked && !isOver(stage) && !(stage === "billed" && !c.invoice)) return { id: "answer" };
  // An old case that was finished before the new dashboard is not put on the list.
  if (TO_BILL.includes(stage) && isTracked(c) && p.more?.state !== "asked") return { id: "bill" };
  return null;
}

/* ── Actions ──────────────────────────────────────────────────────────────
   Each one gets { doc, p, me, d, partner, at, side, log, move }: the case (changed in place), its portal part, who is
   asking, what they sent, the company, and the time. `from` lists the steps it is allowed on; `by` who may do it. */
const reason = (d, max = 200) => {
  const text = cleanText(d.text, max);
  if (!text) throw bad("Please write a reason.");
  return text;
};

// Files the caller uploaded through the portal: only keys from this company's own folder (or the team's) are accepted.
function filesFrom(list, { side, partner, max = 20 }) {
  if (!Array.isArray(list) || list.length > max) throw bad(`You can add up to ${max} files at once.`);
  const folder = side === "team" ? "team" : String(partner._id);
  return list.map((f) => {
    const key = String(f?.key || "");
    const start = `partner-cases/${folder}/`;
    if (!key.startsWith(start) || !/^[A-Za-z0-9][\w.-]{0,200}$/.test(key.slice(start.length))) throw bad("This file was not uploaded here. Please add it again.");
    return { key, name: cleanText(f.name, 255) || "Document", type: cleanText(f.type, 100), size: cleanText(f.size, 40) };
  });
}
function addDocs({ doc, p, me, side, at }, files, extra) {
  const known = new Set((p.docs || []).map((x) => x.key));
  const fresh = files.filter((f) => !known.has(f.key));
  p.docs = [...(p.docs || []), ...fresh.map((f) => ({ ...f, kind: "other", by: me.name, side, at, ...extra }))];
  return showOnOldPages(doc, p) && fresh;
}
// The old pages show `attachments` to the partner, so only files the partner may see are copied there. Not a receipt:
// files in `attachments` can be offered to the doctor.
function showOnOldPages(doc, p) {
  const there = new Set((doc.attachments || []).map((x) => x.key));
  for (const x of p.docs || []) if (!x.draft && x.kind !== "receipt" && x.see?.includes("partner") && !there.has(x.key)) doc.attachments.push({ name: x.name, key: x.key, type: x.type, size: x.size });
  return true;
}
const sameJustNow = (last, text, id, at) => last && last.text === text && String(last.byId) === String(id) && at - new Date(last.at) < 5000;

// The case no longer uses this link. The room itself stays open until somebody of our team closes it.
function dropLink(doc, p, at) {
  if (hasVideo(doc) && (doc.videoLink || currentRoom(p))) p.relinkAt = at;
  doc.videoLink = "";
  if (p.rooms?.length) p.rooms = p.rooms.map((r) => ({ ...(r.toObject?.() || r), old: true }));
  p.linkSent = undefined;
}
function videoLinkFrom(value) {
  let url;
  try { url = new URL(cleanText(value, 1000)); } catch { /* checked below */ }
  if (url?.protocol !== "https:") throw bad("Paste the full video link. It starts with https://");
  return url.href;
}

// This person already opened the PINs of the link that the case has now.
const sawPinsBefore = (p, id) => (p.log || []).some((l) => l.action === "sawPins" && String(l.byId) === String(id) && new Date(l.at) >= new Date(currentRoom(p)?.at || 0));

const BOTH = ["partner", "team"], TEAM = ["team"], PARTNER = ["partner"];
const BEFORE_BILL = ["sent", "offer", "approved", "ready", "live", "report", "check", "done"];
const ALWAYS = [...BEFORE_BILL, "billed", "paid", "cancelled"];

const ACTIONS = {
  // Team: a doctor, a time and a price. If the partner already approved this much, they are not asked again.
  offer: {
    by: TEAM, from: ["sent", "offer", "approved", "ready"],
    run({ doc, p, d, at, partner, log, move, doctor, docId }) {
      const currency = currencyOf(partner), kind = kindOf(doc.serviceType);
      const name = doctor ? doctor.name : cleanText(d.doctor, 120);
      if (name.length < 3) throw bad("Choose the doctor.");
      const when = new Date(Number(d.at));
      if (!(when > at)) throw bad("Choose a time that is still to come.");
      const feeCents = wholeCents(d.fee, "Type the price.");
      const costCents = d.cost || 0;
      if (!Number.isInteger(costCents) || costCents < 0 || costCents > MAX_AMOUNT_CENTS) throw bad("Check what we pay the doctor.");
      const place = kind === "clinic" ? cleanText(d.place, 300) : "";
      if (kind === "clinic" && place.length < 5) throw bad("Type the clinic and address.");
      if (!p.zone) {
        if (!validZone(d.zone)) throw bad("Choose the time zone of the patient.");
        p.zone = d.zone;
      }
      // The files this doctor may open, never a payment receipt. A typed doctor has no login.
      const receipts = new Set((p.docs || []).filter((f) => f.kind === "receipt").map((f) => f.key));
      const files = new Map([...(p.docs || []).filter((f) => !f.draft), ...(doc.attachments || [])].filter((f) => f.key && !receipts.has(f.key)).map((f) => [docId(f.key), f.key]));
      const share = doctor && Array.isArray(d.share) ? [...new Set(d.share.map((x) => files.get(String(x))))] : [];
      if (share.includes(undefined)) throw bad("One of the files is no longer on this case. Please check the files again.");
      const next = { doctorId: doctor?._id || null, doctor: name, field: doctor?.field || "Doctor", languages: doctor?.languages.join(", ") || "", at: when, feeCents, costCents, currency, place, note: cleanText(d.note, 200) };
      const old = p.offer?.toObject?.() || p.offer;
      if (old && Object.keys(next).every((k) => String(old[k]) === String(next[k]))) {
        // Pressed twice, or only other files: the visit stays as it is.
        if (String(old.share || []) === String(share)) return;
        p.offer.share = share;
        log("Changed the files the doctor may open", { team: true });
        return;
      }
      const covered = Boolean(p.gop) && p.gop.currency === currency && feeCents <= p.gop.limitCents;
      p.offer = { ...next, share, id: randomBytes(6).toString("hex") };
      p.again = "";
      if (!covered) p.gop = undefined;
      // The visit is confirmed again. The same doctor and time can keep the room, everything else needs a new link.
      const sameVisit = Boolean(old) && String(old.doctorId || old.doctor) === String(next.doctorId || next.doctor) && +new Date(old.at) === +when;
      if (!sameVisit || !currentRoom(p)) dropLink(doc, p, at);
      p.spareAskedAt = undefined;
      doc.assignedDoctor = covered ? next.doctorId : null;
      log(covered ? `Changed to ${name}. The price is still inside your approval` : `Found ${name} for ${money(feeCents, currency)}`);
      move(covered ? "approved" : "offer");
    },
  },
  // Partner: the guarantee of payment (GOP)
  approve: {
    by: PARTNER, from: ["offer"],
    run(x) {
      const { doc, p, d, me, at, log, move } = x;
      if (!p.offer) throw wrongStep();
      if (d.offer !== p.offer.id) throw new FlowError(409, "offer_changed", "The offer changed while you were reading it. Please look at it again.");
      const limitCents = wholeCents(d.limit, "Type the amount.");
      if (limitCents < p.offer.feeCents) throw bad(`The limit must be ${money(p.offer.feeCents, p.offer.currency)} or more.`);
      p.gop = { limitCents, currency: p.offer.currency, ref: cleanText(d.ref, 60), by: me.name, byId: me.id, at };
      if (d.files?.length) addDocs(x, filesFrom(d.files, { ...x, max: 1 }), { see: ["partner"] });
      doc.assignedDoctor = p.offer.doctorId || null;
      log(`Approved up to ${money(limitCents, p.offer.currency)}`);
      move("approved");
    },
  },
  again: {
    by: PARTNER, from: ["offer"],
    run({ doc, p, d, at, log, move }) {
      if (d.offer !== p.offer?.id) throw new FlowError(409, "offer_changed", "The offer changed while you were reading it. Please look at it again.");
      p.again = reason(d);
      p.lastOffer = p.offer;
      p.offer = undefined;
      dropLink(doc, p, at);
      log(`Asked for another option: ${p.again}`);
      move("sent");
    },
  },
  // A partner only before they approve the price. Our team also later: the doctor or the patient may not come.
  cancel: {
    by: BOTH, from: { partner: ["sent", "offer"], team: ["sent", "offer", "approved", "ready", "live"] },
    run({ doc, p, d, at, log, move }) {
      p.cancelled = reason(d);
      if (currentRoom(p)) dropLink(doc, p, at);
      log(`Cancelled the case: ${p.cancelled}`);
      move("cancelled");
    },
  },
  // Team: the visit is booked. With the video switch on, a video visit can be confirmed first and get its link later.
  open: {
    by: TEAM, from: ["approved"],
    run({ doc, p, d, at, log, move }) {
      const video = kindOf(doc.serviceType) === "video" && !(hasVideo(doc) && !d.videoLink);
      if (video) {
        const link = videoLinkFrom(d.videoLink);
        if (currentRoom(p)) dropLink(doc, p, at);
        doc.videoLink = link;
      }
      log(video ? "Added the video link. The visit is booked" : "Confirmed the visit");
      move("ready");
    },
  },
  link: {
    by: TEAM, from: ["ready", "live"],
    run({ doc, p, d, at, log }) {
      if (kindOf(doc.serviceType) !== "video") throw bad("This is not a video visit.");
      const link = videoLinkFrom(d.videoLink);
      if (link === doc.videoLink && !p.spareAskedAt) return;
      if (link !== doc.videoLink) dropLink(doc, p, at);
      doc.videoLink = link;
      p.spareAskedAt = undefined;
      p.linkSent = undefined;
      log("Changed the video link");
    },
  },
  // The video room of the case. Only cases.js runs these, after it looked at the room itself.
  room: {
    by: TEAM, from: ["ready", "live"], internal: true,
    run({ doc, p, d, me, at, log }) {
      const now = currentRoom(p);
      if (!hasVideo(doc) || !p.offer) throw bad("This is not a video visit.");
      if (now?.roomId === d.roomId) return; // pressed twice
      if (at.getTime() < madeFrom(p.offer.at)) throw new FlowError(409, "too_early", "The video link can be made from 48 hours before the visit.");
      // `instead` is the link that the admin saw. When there is another one now, somebody was faster.
      if (String(d.instead || "") !== (now?.roomId || (doc.videoLink ? "pasted" : ""))) throw new FlowError(409, "already_made", "There is already a video link for this visit. Please look at the case again.");
      if ((p.rooms || []).some((r) => r.roomId === d.roomId)) throw bad("This is the old video link. Please make a new one.");
      const again = Boolean(now || doc.videoLink);
      if (again) dropLink(doc, p, at);
      p.rooms = [...(p.rooms || []), { roomId: d.roomId, at, by: me.name, byId: me.id }];
      p.spareAskedAt = undefined;
      log(again ? "Made a new video link. The old one is not used any more" : "Made the video link");
    },
  },
  roomClosed: {
    by: TEAM, from: ALWAYS, internal: true,
    run({ p, d, log }) {
      const room = (p.rooms || []).find((r) => r.roomId === d.roomId);
      if (room.closed) return;
      room.closed = true;
      log(room.old ? "Closed the old video link" : "Closed the video link", { team: true });
    },
  },
  roomLonger: { by: TEAM, from: ["ready", "live"], internal: true, run({ log }) { log("Kept the video link open longer", { team: true }); } },
  // Somebody is about to see the PINs. The PIN itself is never written down.
  sawPins: {
    by: BOTH, from: ["ready", "live"], internal: true,
    run({ p, me, side, log }) {
      const text = side === "team" ? "Opened the link and both PINs" : "Opened the link and the patient’s PIN";
      // The page opens them by itself, so it is written once for each person and link.
      if (sawPinsBefore(p, me.id)) return;
      log(text, { team: side === "team" });
    },
  },
  linkSent: {
    by: BOTH, from: ["ready", "live"],
    run({ doc, p, d, me, at, log }) {
      if (kindOf(doc.serviceType) !== "video" || !(doc.videoLink || currentRoom(p))) throw wrongStep();
      const how = ["WhatsApp", "email", "copied"].includes(d.how) ? d.how : "copied";
      p.linkSent = { at, by: me.name, how };
      log(how === "copied" ? "Copied the patient’s link" : `Sent the patient their link (${how})`);
    },
  },
  // "The video does not open? Tell us" only tells the team.
  askSpare: {
    by: PARTNER, from: ["ready", "live"],
    run({ doc, p, at, log }) {
      if (kindOf(doc.serviceType) !== "video") throw wrongStep();
      if (p.spareAskedAt) return;
      p.spareAskedAt = at;
      log("Said the video link does not work");
    },
  },
  // By our team, or by the system when both were in the video room (startVisits in cases.js). Then `at` is that moment, so
  // the line goes to its place in the history.
  start: {
    by: TEAM, from: ["ready"],
    run({ p, me, at, log, move }) {
      const system = me.role === "system";
      p.startedAt = at;
      log(system ? "The visit started. The doctor and the patient are in the room" : "The visit started");
      if (system) p.log = [...p.log].sort((x, y) => new Date(x.at) - new Date(y.at));
      move("live");
    },
  },
  finish: { by: TEAM, from: ["live"], run({ p, at, log, move }) { p.finishedAt = at; p.spareAskedAt = undefined; log("The visit is finished"); move("report"); } },
  // Team: adds the report that the doctor sent. The partner does not see it before `release`. After the bill the step of
  // the case stays as it is, so a late report changes nothing about the bill.
  sign: {
    by: TEAM, from: ["report", "done", "billed", "paid"],
    run(x) {
      const { p, d, me, at, log, move } = x;
      if (p.report || toCheck(p)) throw wrongStep();
      const found = cleanLines(d.found, 3000), advice = cleanLines(d.advice, 3000);
      if (found.length < 5 || advice.length < 5) throw bad("Fill in what the doctor found and advised.");
      if (!["file", "none"].includes(d.rx)) throw bad("Choose if there is a prescription.");
      const paper = filesFrom(d.paper || [], { ...x, max: 1 }), rx = filesFrom(d.prescription || [], { ...x, max: 1 });
      const drafts = (p.docs || []).filter((f) => f.draft);
      const keep = d.rx === "file" && !rx.length ? drafts.filter((f) => f.kind === "prescription") : [];
      if (!paper.length) throw bad("Add the report that the doctor signed.");
      if (d.rx === "file" && !rx.length && !keep.length) throw bad("Add the prescription copy.");
      p.docs = [...(p.docs || []).filter((f) => !f.draft), ...keep];
      if (d.rx === "file") addDocs(x, rx, { kind: "prescription", draft: true });
      addDocs(x, paper, { kind: "report", draft: true });
      p.draft = { found, advice, medicines: cleanLines(d.medicines, 2000), rx: d.rx, by: me.name, at };
      p.sentBack = "";
      log("Added the report that the doctor sent", { team: true });
      if (TO_BILL.includes(p.stage)) move("check");
    },
  },
  sendBack: {
    by: TEAM, from: ["check", "billed", "paid"],
    run({ p, d, log, move }) {
      if (!toCheck(p)) throw wrongStep();
      p.sentBack = reason(d);
      log(`The report needs a change: ${p.sentBack}`, { team: true });
      if (p.stage === "check") move("report");
    },
  },
  release: {
    by: TEAM, from: ["check", "billed", "paid"],
    run({ doc, p, at, log, move }) {
      if (!toCheck(p)) throw wrongStep();
      const draft = p.draft.toObject?.() || p.draft;
      p.report = { ...draft, sentAt: at, seen: false };
      p.draft = undefined;
      p.docs = (p.docs || []).map((f) => { const x = f.toObject?.() || f; return x.draft ? { ...x, draft: undefined, see: ["partner"] } : x; });
      showOnOldPages(doc, p);
      log("Checked the medical report and sent it");
      if (p.stage === "check") move("done");
    },
  },
  seeReport: { by: PARTNER, from: ALWAYS, run({ p }) { if (p.report && !p.report.seen) p.report.seen = true; } },
  // The visit cost more than approved: ask before billing.
  askMore: {
    by: TEAM, from: TO_BILL,
    run({ p, d, partner, log }) {
      if (p.more?.state === "asked") throw new FlowError(409, "already_asked", "We already asked the partner. Please wait for the answer.");
      const currency = p.gop?.currency || currencyOf(partner);
      const amountCents = wholeCents(d.amount, "Type the amount.");
      if (p.gop && amountCents <= p.gop.limitCents) throw bad("The partner already approved this amount. You can send the bill.");
      const why = cleanText(d.why, 160).replace(/[.\s]+$/, "");
      if (why.length < 5) throw bad("The partner needs a reason.");
      p.more = { amountCents, currency, why, state: "asked", answer: "" };
      log(p.gop ? `Asked to approve ${money(amountCents, currency)} instead of ${money(p.gop.limitCents, currency)}: ${why}` : `Asked to approve ${money(amountCents, currency)}: ${why}`);
    },
  },
  approveMore: {
    by: PARTNER, from: TO_BILL,
    run({ p, d, me, at, log }) {
      if (p.more?.state !== "asked") throw wrongStep();
      if (d.amount !== p.more.amountCents) throw new FlowError(409, "offer_changed", "The price changed while you were reading it. Please look at it again.");
      p.gop = { ref: p.gop?.ref || "", limitCents: p.more.amountCents, currency: p.more.currency, by: me.name, byId: me.id, at };
      p.more.state = "yes";
      log(`Approved ${money(p.more.amountCents, p.more.currency)}`);
    },
  },
  refuseMore: {
    by: PARTNER, from: TO_BILL,
    run({ p, d, log }) {
      if (p.more?.state !== "asked") throw wrongStep();
      p.more.answer = reason(d);
      p.more.state = "no";
      log(`Did not approve the higher price: ${p.more.answer}`);
    },
  },
  // The last steps of a bill. Only bills.js runs them, after the invoice itself is saved.
  billed: {
    by: TEAM, from: [...TO_BILL, "billed"], internal: true,
    run({ doc, d, log, move }) {
      if (doc.invoice) return;
      doc.invoice = d.invoice._id;
      doc.amountCents = d.invoice.amountCents;
      doc.currency = d.invoice.currency;
      log(`Sent bill ${d.invoice.invoiceNumber} for ${money(d.invoice.amountCents, d.invoice.currency)}`);
      move("billed");
    },
  },
  paid: {
    by: TEAM, from: ["billed", "paid"], internal: true,
    run({ p, invoice, log, move }) {
      if (p.log.some((l) => l.action === "paid")) return;
      log(`Bill ${invoice.invoiceNumber} is paid`);
      move("paid");
    },
  },
  // Partner: "I have paid". It tells our team and changes nothing about the invoice.
  saidPaid: {
    by: PARTNER, from: ["billed"],
    run(x) {
      const { p, d, me, at, invoice, log } = x;
      if (!invoice) throw wrongStep();
      if (invoice.paymentLink) throw new FlowError(409, "payment_link", "This bill has a payment link. It is marked as paid by itself when you pay.");
      const date = cleanDate(d.date), day = new Date(`${date}T00:00:00Z`);
      if (!date || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date || date < "2020") throw bad("Choose the day of the payment.");
      // "Today" is the day where it starts first (UTC+14), so nobody is refused because of their time zone.
      if (date > new Date(at.getTime() + 14 * 36e5).toISOString().slice(0, 10)) throw bad("The day of the payment cannot be in the future.");
      const ref = cleanText(d.ref, 60), [receipt] = filesFrom(d.files || [], { ...x, max: 1 }), file = receipt?.key || "";
      if (p.payment?.state === "said") {
        if (p.payment.date === date && p.payment.ref === ref && p.payment.file === file) return; // pressed twice
        throw new FlowError(409, "already_said", "You already told us that this bill is paid. We are checking it.");
      }
      if (receipt) {
        const known = (p.docs || []).find((f) => f.key === file);
        if (known && known.kind !== "receipt") throw bad("This file is already on the case. Please add the receipt again.");
        addDocs(x, [receipt], { kind: "receipt", see: ["partner"] });
      }
      p.payment = { state: "said", at, by: me.name, byId: me.id, date, ref, file, answer: "" };
      log(`Said that bill ${invoice.invoiceNumber} was paid on ${dayText(day)}${ref ? `, reference ${ref}` : ""}${file ? ", with a receipt" : ""}`);
    },
  },
  notPaid: {
    by: TEAM, from: ["billed"],
    run({ p, d, invoice, log }) {
      if (p.payment?.state !== "said") throw wrongStep();
      p.payment.answer = reason(d);
      p.payment.state = "no";
      log(`Did not get the payment for bill ${invoice?.invoiceNumber || ""}: ${p.payment.answer}`);
    },
  },
  message: {
    by: BOTH, from: ALWAYS,
    run({ doc, d, me, side, at }) {
      const body = cleanLines(d.text, 1000);
      if (!body) throw bad("Write a message first.");
      const last = chatOf(doc).at(-1);
      if (sameJustNow(last && { text: last.body, byId: last.authorId, at: last.createdAt }, body, me.id, at)) return;
      doc.messages.push({ body, authorId: me.id, authorName: me.name, authorRole: side === "team" ? "admin" : "partner", createdAt: at });
    },
  },
  note: {
    by: TEAM, from: ALWAYS,
    run({ p, d, me, at }) {
      const text = cleanText(d.text, 500);
      if (!text) throw bad("Write a note first.");
      if (sameJustNow(p.notes?.at(-1), text, me.id, at)) return;
      p.notes = [...(p.notes || []), { at, who: me.name, byId: me.id, text }];
    },
  },
  addDocs: {
    by: BOTH, from: ALWAYS,
    run(x) {
      const { d, side, log } = x;
      const files = filesFrom(d.files, x);
      if (!files.length) throw bad("Choose a file first.");
      const see = side === "partner" || d.see === true ? ["partner"] : [];
      const added = addDocs(x, files, { see });
      if (added.length) log(`Added ${added.length === 1 ? added[0].name : `${added.length} documents`}`, { team: side === "team" && !see.length });
    },
  },
  removeDoc: {
    by: TEAM, from: ALWAYS,
    run({ doc, p, d, log, docId }) {
      const known = [...(p.docs || []), ...doc.attachments];
      const hit = known.find((f) => f.key && docId(f.key) === d.id);
      if (!hit) return;
      if (hit.draft) throw bad("This file belongs to the report. Ask for a change to replace it.");
      const { key, name } = hit;
      p.docs = (p.docs || []).filter((f) => f.key !== key);
      doc.attachments = doc.attachments.filter((f) => f.key !== key);
      log(`Removed ${name}`, { team: true });
    },
  },
  edit: {
    by: BOTH, from: BEFORE_BILL,
    run({ doc, p, d, at, log }) {
      const before = JSON.stringify([doc.patient, doc.location, p.ref, p.email]);
      const put = (key, max, save) => { if (typeof d[key] === "string") save(cleanText(d[key], max)); };
      // Checked only when it is changed, so an old case with a strange value can still be saved.
      const old = { name: nameOf(doc), gender: doc.patient.gender, dob: doc.patient.dob, phone: doc.patient.phone, email: p.email };
      for (const k of Object.keys(READ)) {
        if (typeof d[k] !== "string" || cleanText(d[k], 200) === (old[k] || "")) continue;
        const v = READ[k](d[k], at);
        if (v === null) throw bad(WRONG[k]);
        if (k === "email") p.email = v; else doc.patient[k] = k === "name" ? v || NO_NAME : v;
      }
      put("phoneCountry", 2, (v) => { p.phoneCountry = countryName(v) ? v : ""; });
      put("language", 60, (v) => { doc.patient.language = v; });
      put("policy", 100, (v) => { doc.patient.policyId = v; });
      put("address", 160, (v) => { doc.location.address = v; });
      put("pharmacy", 200, (v) => { doc.location.pharmacyAddress = v; });
      put("ref", 60, (v) => { p.ref = v; });
      if (JSON.stringify([doc.patient, doc.location, p.ref, p.email]) !== before) log("Changed the patient details");
    },
  },
};

// Checks who is asking and the step, then changes `doc`. Throws a FlowError when it is not allowed.
function applyAction({ doc, invoice, partner, side, me, action, data = {}, doctor = null, docId, internal = false, at = new Date() }) {
  if (doc.source === "white-label") throw new FlowError(409, "white_label_case", "This is a white label booking. Use its own page.");
  const rule = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : null;
  if (!rule || (rule.internal && !internal)) throw bad("Unknown action.");
  if (!rule.by.includes(side)) throw new FlowError(403, "not_allowed", "You cannot do this.");
  const stage = stageOf(doc, invoice);
  if (!(Array.isArray(rule.from) ? rule.from : rule.from[side]).includes(stage)) {
    if (action === "cancel" && side === "partner" && stage !== "cancelled") throw new FlowError(409, "approved", "This case is approved. Please write to us in the chat.");
    throw wrongStep();
  }
  if (isBilling(doc.portal, at)) throw new FlowError(409, "busy", "The bill is being made. Please try again in a moment.");

  if (!doc.portal) doc.portal = {};
  const p = doc.portal;
  p.stage = stage;
  if (!p.log?.length) p.log = oldHistory(doc);
  const log = (text, { team = false } = {}) => { p.log = [...p.log, { at, who: me.name, byId: me.id, side, action, text, team }]; };
  const move = (to) => {
    p.stage = to;
    const status = STATUS_OF[to];
    if (doc.status === status) return;
    doc.status = status;
    doc.statusHistory.push({ status, at, byId: me.id, byName: me.name, byRole: side === "team" ? me.role || "admin" : "partner" });
  };
  rule.run({ doc, p, invoice, me, d: data && typeof data === "object" ? data : {}, partner, at, side, log, move, doctor, docId });
  p.rev = (p.rev || 0) + 1;
}

// The history of a case the old pages made, in the new words.
const OLD_WORDS = { submitted: "Sent the case", assigned: "The visit is booked", "in-progress": "The visit started", completed: "The visit is finished", invoiced: "The bill was sent", cancelled: "Cancelled the case" };
const oldHistory = (c) =>
  (c.statusHistory || []).map((h) => ({ at: h.at, who: h.byName || "", byId: h.byId, side: h.byRole === "partner" ? "partner" : "team", action: "old", text: OLD_WORDS[h.status] || h.status, team: false }));

module.exports = { FlowError, bad, wrongStep, STATUS_OF, stageOf, isTracked, isOver, saidPaid, oldOpen, TO_BILL, isBilling, todo, chatOf, money, cleanLines, wholeCents, currencyOf, filesFrom, applyAction, sawPinsBefore, oldHistory, ACTIONS };
