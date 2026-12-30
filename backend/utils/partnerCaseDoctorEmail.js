// Emails to the doctor of a partner case: when the case is sent to the partner with this doctor, when the visit is
// confirmed, and when the doctor is changed or the case is cancelled. The booking emails are not touched.
//
// planDoctorEmails runs inside the change of the case, so what it writes is saved together with the action: a second press
// saves nothing new and sends nothing. sendDoctorEmails runs after the answer and never throws.
//
// What is wrong with the patient is in the email because the doctor needs it. The patient's name, phone, email, birth date,
// address and policy number, the partner's price and our cost never are.
//
// Switch: PARTNER_CASE_DOCTOR_EMAIL. OFF unless it is exactly true.
const mailer = require("./sendEmail");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const PartnerCase = require("../models/PartnerCase");
const { doctorEmailEnabled } = require("../services/partnerPortal/switches");
const { serviceName } = require("../services/partnerPortal/services");
const { nameOf } = require("../services/partnerPortal/patient");
const { sharedDocs } = require("../services/partnerPortal/view");

const URGENCY = { routine: "Routine", urgent: "Urgent", emergency: "Emergency" };
const frontendBase = () => String(process.env.FRONTEND_URL || "https://humancareconnect.co").split(",")[0].trim().replace(/\/+$/, "");
const same = (a, b) => String(a || "") === String(b || "");

// `before` is the offer's id before the action. `portal.told` remembers which doctor was told about which time.
// Returns the emails to send: [{ kind, doctorId, at }].
function planDoctorEmails(doc, action, { before, doctor }) {
  const p = doc.portal, o = p.offer, told = p.told;
  if (!doctorEmailEnabled()) return [];
  const mails = [];
  if (action === "offer" && o.id !== before) {
    const change = told && !same(told.doctorId, o.doctorId);
    if (change && told.state !== "none") mails.push({ kind: "changed", doctorId: told.doctorId, at: told.visitAt });
    if (!o.doctorId) p.told = undefined; // a typed name: we have no email
    else {
      const newTime = !told || change || +told.visitAt !== +o.at, state = doctor?.email ? "sent" : "none";
      if (newTime && doctor?.email) mails.push({ kind: told && !change ? "moved" : "offer", doctorId: o.doctorId, at: o.at });
      if (newTime) p.told = { doctorId: o.doctorId, visitAt: o.at, state };
    }
  }
  if (action === "open" && o?.doctorId) {
    // Without a record the switch was off when the offer was made.
    if (!told) p.told = { doctorId: o.doctorId, visitAt: o.at, state: "sent" };
    if (p.told.state !== "none" && !p.told.confirmed) {
      p.told.confirmed = true;
      mails.push({ kind: "confirmed", doctorId: o.doctorId, at: o.at });
    }
  }
  if (action === "cancel" && told && told.state !== "none") mails.push({ kind: "cancelled", doctorId: told.doctorId, at: told.visitAt });
  return mails;
}

// The partner's own words can hold the patient's details, so those are taken out.
const quoted = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function withoutPatient(text, c) {
  let out = String(text || "");
  const cut = (pattern, flags = "giu") => { out = out.replace(new RegExp(pattern, flags), "[removed]"); };
  const whole = (word) => `(?<![\\p{L}\\p{N}])${quoted(word)}(?![\\p{L}\\p{N}])`;
  const name = nameOf(c).trim(), town = [c.location?.city, c.location?.state, c.location?.country].map((x) => String(x || "").toLowerCase());
  cut("[^\\s@<>]+@[^\\s@<>]+\\.[^\\s@<>]+");
  const address = String(c.location?.address || "").trim();
  for (const part of [address, ...address.split(",")].map((x) => x.trim())) if (part.length > 4 && !town.includes(part.toLowerCase())) cut(whole(part));
  if (c.patient?.policyId) cut(whole(c.patient.policyId));
  if (name) cut(whole(name));
  // Short names ("Li", "An") are only taken out as they were typed, so that normal words stay.
  for (const word of name.split(/[\s-]+/)) if (word.length > 1) cut(whole(word), word.length > 3 ? "giu" : "gu");
  const dob = /^(\d{4})-(\d\d)-(\d\d)$/.exec(c.patient?.dob || "");
  if (dob) {
    const [y, m, d] = [`(?:${dob[1]}|${dob[1].slice(2)})`, `0?${+dob[2]}`, `0?${+dob[3]}`], s = "[\\s./,-]+";
    const month = `${new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(new Date(c.patient.dob))}\\p{L}*`, day = `${d}(?:st|nd|rd|th)?(?:\\s+of)?`;
    for (const order of [[y, m, d], [d, m, y], [m, d, y], [day, month, y], [month, day, y]]) cut(`(?<!\\d)${order.join(s)}(?!\\d)`);
  }
  // Phone numbers: nine digits or more, or the end of the patient's own number.
  const own = String(c.patient?.phone || "").replace(/\D/g, "").slice(-6);
  out = out.replace(/\+?\d[\d\s().-]{4,}\d/g, (x) => { const n = x.replace(/\D/g, ""); return n.length > 8 || (own.length === 6 && n.endsWith(own)) ? "[removed]" : x; });
  return out.replace(/[\s,]+/g, (x) => (x.includes(",") ? ", " : " ")).trim();
}

function visitTime(at, zone) {
  if (!at) return "";
  const f = (more) => new Intl.DateTimeFormat("en-GB", { timeZone: zone || "UTC", ...more });
  const gmt = f({ timeZoneName: "shortOffset" }).formatToParts(new Date(at)).find((x) => x.type === "timeZoneName")?.value || "GMT";
  const place = zone && zone.includes("/") ? `${zone.split("/").pop().replace(/_/g, " ")} time, ` : "";
  return `${f({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(at))}, ${f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(at))} (${place}${gmt})`;
}

const WORDS = {
  offer: { subject: "a visit for you", badge: "New case", intro: "We would like you to see this patient. The visit is not confirmed until the partner approves it. We write to you again when it is confirmed." },
  moved: { subject: "a new time for the visit", badge: "New time", intro: "The time of this visit has changed. The visit is not confirmed until the partner approves it. We write to you again when it is confirmed." },
  confirmed: { subject: "the visit is confirmed", badge: "Visit confirmed", intro: "This visit is confirmed. Please keep this time free." },
  changed: { subject: "another doctor takes this visit", badge: "Doctor changed", intro: "Another doctor takes this visit. You do not have to do anything, and you can no longer open its reports." },
  cancelled: { subject: "the visit is cancelled", badge: "Case cancelled", intro: "This case is cancelled. You do not have to do anything, and you can no longer open its reports." },
};
// The partner already approved this price, so nobody has to approve again.
const COVERED = "We confirm it soon, and write to you again when it is confirmed.";

function payloadOf(doc, { kind, at }, name) {
  const w = WORDS[kind], p = doc.portal, over = kind === "changed" || kind === "cancelled", place = doc.location || {};
  const count = sharedDocs(doc).length;
  const greeting = name && !/^dr\b/i.test(name) ? `Dr. ${name}` : name || "Doctor";
  return {
    subject: `Case ${doc.caseNumber}: ${w.subject}`,
    badge: w.badge,
    greeting: `Hello ${greeting},`,
    intro: p.stage === "approved" ? w.intro.replace(/The visit is not confirmed.*$/, `The visit is not confirmed yet. ${COVERED}`) : w.intro,
    rows: [
      ["Case number", doc.caseNumber],
      ["Service", serviceName(doc.serviceType)],
      ...(over ? [] : [["Urgency", URGENCY[doc.urgency] || "Routine"]]),
      ["Visit", visitTime(at, p.zone)],
      // Somebody who is no longer on the case gets nothing more about the patient.
      ...(over ? [] : [
        ["City or state", place.city || place.state || place.country],
        ["What is wrong", withoutPatient(doc.patient?.complaint, doc)],
        ["Shared reports", count ? Array.from({ length: count }, (_, i) => `Report ${i + 1}`).join(", ") : "None yet"],
      ]),
    ],
    ...(over ? {} : { ctaUrl: `${frontendBase()}/partner-dashboard/shared-reports/${encodeURIComponent(String(doc._id))}`, ctaLabel: "Open the reports" }),
  };
}

async function sendDoctorEmails(doc, mails) {
  for (const mail of mails) {
    let state = "";
    try {
      const [doctor, enrollment] = await Promise.all([
        Doctor.findById(mail.doctorId).select("name email").lean(),
        Enrollment.findOne({ doctorId: mail.doctorId }).select("email").lean(),
      ]);
      const to = enrollment?.email || doctor?.email;
      if (to) await mailer.sendBookingNotificationEmail(to, payloadOf(doc, mail, doctor?.name));
      else state = "none";
    } catch (err) {
      state = "failed";
      console.error("[partner-case-doctor-email] one email failed (non-fatal):", err.message);
    }
    // The team then sees that this doctor was not told.
    if (state) await PartnerCase.updateOne({ _id: doc._id, "portal.told.doctorId": mail.doctorId }, { $set: { "portal.told.state": state } }, { timestamps: false }).catch(() => {});
  }
}

module.exports = { planDoctorEmails, sendDoctorEmails, _internals: { withoutPatient, visitTime, payloadOf } };
