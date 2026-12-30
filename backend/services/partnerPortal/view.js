// What each side receives for a case. Both views are built field by field and never copy the document, so a new field in
// the database is not sent to anybody until it is added here. A partner never gets: what we pay the doctor, our profit,
// team notes, unsent reports, files only the team can see, staff names, or the team's own history lines.
const { createHash } = require("node:crypto");
const { doctorEmailEnabled } = require("./switches");
const { stageOf, isTracked, todo, chatOf, oldHistory, saidPaid, oldOpen } = require("./flow");
const { kindOf } = require("./services");
const { hasVideo, linkOf, currentRoom, madeFrom } = require("./videoRooms");
const { nameOf, missingOf } = require("./patient");
const { countryCode, countryName, needsPharmacy, validZone } = require("./places");

const TEAM_NAME = "Humancare";
const ms = (date) => (date ? new Date(date).getTime() : 0);

// A file's public id. The storage key itself is not sent.
const docId = (key) => createHash("sha256").update(String(key)).digest("hex").slice(0, 24);

// The new files, then files of the old form that are only in `attachments`.
function allDocs(c) {
  const docs = c.portal?.docs || [], known = new Set(docs.map((d) => d.key));
  const old = (c.attachments || [])
    .filter((a) => a.key && !known.has(a.key))
    .map((a) => ({ key: a.key, name: a.name, type: a.type, kind: "other", by: "", side: "partner", at: c.createdAt, see: ["partner"] }));
  return [...docs, ...old];
}
const partnerMaySee = (d) => !d.draft && Boolean(d.see?.includes("partner"));
const docsFor = (c, side) => (side === "team" ? allDocs(c) : allDocs(c).filter(partnerMaySee));

// The files that the doctor of the offer may open. A file that was removed from the case is gone here too, and a payment
// receipt is never one of them.
const sharedDocs = (c) => { const docs = allDocs(c).filter((d) => !d.draft && d.kind !== "receipt"); return (c.portal?.offer?.share || []).map((key) => docs.find((d) => d.key === key)).filter(Boolean); };

// Did the doctor get an email? "sent", "none" (we have no email), "failed", or "" when emails are off or not needed yet.
function doctorEmail(p, stage) {
  if (!doctorEmailEnabled() || !["offer", "approved", "ready", "cancelled"].includes(stage)) return "";
  if (p.offer && !p.offer.doctorId) return "none";
  return p.told?.state || "";
}

// The video link of a case, or null when the video switch is off or it is no video visit. `from`: from when a link can be
// made. A partner gets no PIN and nothing about old rooms.
function videoView(c, team, stage, rooms) {
  if (!hasVideo(c)) return null;
  const p = c.portal || {}, now = currentRoom(p), info = now && rooms?.get(now.roomId);
  return {
    from: p.offer && ["approved", "ready", "live"].includes(stage) ? madeFrom(p.offer.at) : 0,
    changed: Boolean(p.relinkAt) && !p.linkSent,
    room: info ? { state: info.state, made: info.made, until: info.until, ...(team ? { id: now.roomId } : {}) } : null,
    ...(team ? { old: oldOpen(c, rooms).map((r) => ({ id: r.roomId, made: rooms.get(r.roomId).made, until: rooms.get(r.roomId).until })) } : {}),
  };
}

// The fields a list row needs. The case page adds the rest.
function rowView(c, side, { invoice, partner, rooms }) {
  const p = c.portal || {}, team = side === "team", stage = stageOf(c, invoice);
  const code = p.countryCode || countryCode(c.location?.country);
  const place = c.location || {}, video = kindOf(c.serviceType) === "video";
  const o = p.offer;
  const last = [p.log?.at(-1)?.at, chatOf(c).at(-1)?.createdAt, c.statusHistory?.at(-1)?.at, c.createdAt].map(ms);
  const pharmacy = place.pharmacyAddress || "";
  const open = !["paid", "cancelled", "billed"].includes(stage);
  return {
    id: String(c._id),
    no: c.caseNumber,
    stage: !team && stage === "check" ? "report" : stage, // a partner does not hear about a report before it is sent
    todo: todo(c, side, stage, rooms),
    old: !isTracked(c), // made or moved by the old pages: some parts can be empty
    waiting: ms(p.spareAskedAt) || Math.max(...last),
    at: ms(c.createdAt),
    service: c.serviceType,
    problem: c.patient?.complaint || "",
    urgency: c.urgency || "routine",
    ref: p.ref || "",
    policy: c.patient?.policyId || "",
    partner: partner?.companyName || "",
    patient: { name: nameOf(c), dob: c.patient?.dob || "", gender: c.patient?.gender || "", phone: c.patient?.phone || "", phoneCountry: p.phoneCountry || "", email: p.email || "", language: c.patient?.language || "" },
    place: { code, country: code ? countryName(code) : place.country || "", state: place.state || "", city: place.city || "", zone: validZone(p.zone) ? p.zone : "", address: place.address || "", pharmacy },
    missing: open && isTracked(c) ? [...missingOf(c, p.email), ...(needsPharmacy(code) && !pharmacy ? ["pharmacy"] : [])] : [],
    offer: o ? {
      id: o.id, doctor: o.doctor, field: o.field, at: ms(o.at), fee: o.feeCents, currency: o.currency, place: o.place || "", note: o.note || "",
      ...(team ? { doctorId: o.doctorId ? String(o.doctorId) : "", cost: o.costCents || 0, languages: o.languages || "", share: (o.share || []).map(docId) } : {}),
    } : null,
    // An old case has a doctor's name but no offer.
    doctor: o?.doctor || c.assignedDoctor?.name || "",
    link: video ? (currentRoom(p) ? linkOf(currentRoom(p).roomId) : c.videoLink || "") : "",
    video: videoView(c, team, stage, rooms),
    linkSent: p.linkSent ? { at: ms(p.linkSent.at), how: p.linkSent.how } : null,
    spareAsked: ms(p.spareAskedAt),
    reported: Boolean(p.report?.sentAt),
    gop: p.gop ? { limit: p.gop.limitCents, currency: p.gop.currency, ref: p.gop.ref || "", by: p.gop.by, at: ms(p.gop.at) } : null,
    more: p.more?.state ? { amount: p.more.amountCents, currency: p.more.currency, why: p.more.why, state: p.more.state, answer: p.more.answer || "" } : null,
    // `canSay`: the partner can tell us that this bill is paid. One with a payment link is marked as paid by itself.
    bill: invoice ? { ...billView(invoice), ...(team ? {} : { canSay: stage === "billed" && !invoice.paymentLink && !saidPaid(p, stage) }) } : null,
    payment: paymentView(p, stage),
  };
}

const billView = (i) => ({ id: String(i._id), no: i.invoiceNumber, amount: i.amountCents, currency: i.currency || "usd", at: ms(i.createdAt), due: ms(i.dueDate), paidAt: i.status === "paid" ? ms(i.paidAt) || ms(i.updatedAt) : 0 });
// What the partner said about the payment, and our answer. Once the bill is paid there is nothing to ask any more.
const paymentView = (p, stage) => (stage === "billed" && p?.payment?.state ? { state: p.payment.state, at: ms(p.payment.at), by: p.payment.by || "", date: p.payment.date, ref: p.payment.ref || "", answer: p.payment.answer || "" } : null);
const reportView = (r) => ({ found: r.found, advice: r.advice, medicines: r.medicines || "", rx: r.rx || "", at: ms(r.at), sentAt: ms(r.sentAt), seen: Boolean(r.seen) });

function caseView(c, side, x) {
  const p = c.portal || {}, team = side === "team", row = rowView(c, side, x);
  const receipt = row.payment && p.payment.file ? docsFor(c, side).find((d) => d.key === p.payment.file) : null;
  const history = p.log?.length ? p.log : oldHistory(c);
  const log = history
    .filter((l) => team || !l.team)
    .map((l) => ({ at: ms(l.at), who: team || l.side === "partner" ? l.who || (l.side === "team" ? TEAM_NAME : row.partner) : TEAM_NAME, side: l.side, text: l.text }));
  // Marked as paid on the Manual Invoices page: that has no line of its own here.
  if (row.bill?.paidAt && !history.some((l) => l.action === "paid")) log.push({ at: row.bill.paidAt, who: TEAM_NAME, side: "team", text: `Bill ${row.bill.no} is paid` });
  return {
    ...row,
    ...(row.payment ? { payment: { ...row.payment, receipt: receipt ? { id: docId(receipt.key), name: receipt.name || "Receipt" } : null } } : {}),
    rev: p.rev || 0,
    want: ms(p.wantAt),
    // The old form had a day and time without a time zone.
    wantText: p.wantAt ? "" : [c.preferredDate, c.preferredTime].filter(Boolean).join(" "),
    startedAt: ms(p.startedAt),
    finishedAt: ms(p.finishedAt),
    again: p.again || "",
    cancelled: p.cancelled || "",
    report: p.report?.found ? reportView(p.report) : null,
    messages: chatOf(c).map((m) => {
      const mine = m.authorRole === "partner" ? "partner" : "team";
      return { at: ms(m.createdAt), who: mine === "team" && !team ? TEAM_NAME : m.authorName || (mine === "team" ? TEAM_NAME : row.partner), side: mine, text: m.body, ask: Boolean(m.ask) };
    }),
    docs: docsFor(c, side).map((d) => ({ id: docId(d.key), name: d.name || "Document", kind: d.kind || "other", by: d.side === "team" && !team ? TEAM_NAME : d.by || row.partner, side: d.side, at: ms(d.at), ...(team ? { draft: Boolean(d.draft), see: partnerMaySee(d) } : {}) })),
    log,
    ...(team ? {
      lastOffer: p.lastOffer ? { doctorId: p.lastOffer.doctorId ? String(p.lastOffer.doctorId) : "", doctor: p.lastOffer.doctor, field: p.lastOffer.field, languages: p.lastOffer.languages || "", at: ms(p.lastOffer.at), fee: p.lastOffer.feeCents, cost: p.lastOffer.costCents || 0, currency: p.lastOffer.currency, place: p.lastOffer.place || "", note: p.lastOffer.note || "" } : null,
      draft: p.draft?.found ? { ...reportView(p.draft), by: p.draft.by } : null,
      sentBack: p.sentBack || "",
      doctorEmail: doctorEmail(p, row.stage),
      notes: [...(c.adminNotes ? [{ at: 0, who: "", text: c.adminNotes }] : []), ...(p.notes || []).map((n) => ({ at: ms(n.at), who: n.who, text: n.text }))],
      currency: String(x.partner?.billingCurrency || "usd").toLowerCase(),
    } : {}),
  };
}

module.exports = { rowView, caseView, billView, paymentView, docId, docsFor, sharedDocs, TEAM_NAME };
