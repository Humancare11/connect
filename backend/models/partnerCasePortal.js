// The part of a PartnerCase that belongs to the new partner dashboard. Everything is optional: a case from the old form
// or from white label has no `portal` at all. Money is in cents. What a partner may see is decided only in
// services/partnerPortal/view.js.
const mongoose = require("mongoose");

const id = mongoose.Schema.Types.ObjectId;
const sub = (shape) => new mongoose.Schema(shape, { _id: false });
const text = { type: String, default: "" };
const cents = { type: Number, min: 0, validate: { validator: Number.isInteger, message: "Amounts are whole cents." } };

const STAGES = ["sent", "offer", "approved", "ready", "live", "report", "check", "done", "billed", "paid", "cancelled"];

const offer = sub({
  id: text, // changes with every offer, so an approval always means the offer the partner saw
  doctorId: { type: id, ref: "Doctor", default: null },
  doctor: text,
  field: text,
  languages: text,
  at: Date,
  feeCents: cents,
  costCents: cents, // what we pay the doctor: team only
  currency: text,
  place: text,
  note: text,
  share: { type: [String], default: undefined }, // keys of the files this doctor may open: team only
});
const report = sub({
  found: text,
  advice: text,
  medicines: text,
  rx: { type: String, enum: ["file", "none"] },
  by: text,
  at: Date,
  sentAt: Date,
  seen: Boolean,
});

const portalSchema = sub({
  stage: { type: String, enum: STAGES },
  rev: { type: Number, default: 0 }, // goes up with every change; two people cannot save over each other
  requestId: { type: String }, // the form's own id: sending it twice makes one case
  ref: text,
  email: text,
  countryCode: text,
  phoneCountry: text, // whose code the phone number has: several countries share one
  zone: text,
  wantAt: Date,
  agreedAt: Date,
  addedByTeam: Boolean,
  offer: { type: offer, default: undefined },
  lastOffer: { type: offer, default: undefined }, // team only
  told: { type: sub({ doctorId: id, visitAt: Date, confirmed: Boolean, state: { type: String, enum: ["sent", "none", "failed"] } }), default: undefined }, // the doctor we emailed: team only
  again: text,
  gop: { type: sub({ limitCents: cents, currency: text, ref: text, by: text, byId: id, at: Date }), default: undefined },
  more: { type: sub({ amountCents: cents, currency: text, why: text, state: { type: String, enum: ["asked", "yes", "no"] }, answer: text }), default: undefined },
  // The video rooms of this case: only their ids. The one without `old` is the link of the case. Nothing about a PIN.
  rooms: { type: [sub({ roomId: text, at: Date, by: text, byId: id, old: Boolean, closed: Boolean })], default: undefined },
  relinkAt: Date, // a new link replaced one that the patient may already have
  linkSent: { type: sub({ at: Date, by: text, how: text }), default: undefined },
  spareAskedAt: Date,
  startedAt: Date,
  calledFor: String, // the offer whose "the video call has started" was already said (alerts.js)
  finishedAt: Date,
  draft: { type: report, default: undefined }, // a report the team has not sent yet: team only
  sentBack: text, // team only
  report: { type: report, default: undefined },
  cancelled: text,
  billing: { type: sub({ job: text, at: Date }), default: undefined }, // a bill is being made or marked as paid right now
  // The partner told us that the bill is paid ("said"), or we answered that we did not get the money ("no"). It is only a
  // message: the invoice alone decides if the bill is paid. `file` is the key of the receipt in `docs`.
  payment: { type: sub({ state: { type: String, enum: ["said", "no"] }, at: Date, by: text, byId: id, date: text, ref: text, file: text, answer: text }), default: undefined },
  notes: { type: [sub({ at: Date, who: text, byId: id, text })], default: undefined }, // team only
  docs: {
    type: [sub({ key: text, name: text, type: text, size: text, kind: text, by: text, side: text, at: Date, see: { type: [String], default: undefined }, draft: Boolean })],
    default: undefined,
  },
  log: { type: [sub({ at: Date, who: text, byId: id, side: text, action: text, text, team: Boolean })], default: undefined },
});

module.exports = { portalSchema, STAGES };
