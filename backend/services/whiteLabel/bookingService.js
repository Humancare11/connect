// White label booking: the struck-through price, the request slots and the booking itself.
//
// A white label booking is a normal Appointment that the partner pays for: consultationPrice 0, no payment, status
// "pending" with no doctor, and billing { type: "partner", partner, partnerCase }. It is created together with a linked
// PartnerCase (source "white-label") in one transaction, so Admin sees it both in Appointments and in Partner Cases.
// The patient picks a care tile from the partner's enabled specialties (stored as `specialty`, and as `condition` unless
// they typed their own reason); the admin can still change the specialty when assigning a doctor.
//
// Slots (approved answer Q4): the date and time are a request. The partner's daily window (default 08:00-22:00 in the
// patient's own timezone) in slotMinutes steps; a slot is full when this partner already has maxPerSlot open requests
// at that date and time. Patients no longer choose a specialty, so the count is per partner, not per specialty.
const mongoose = require("mongoose");
const Appointment = require("../../models/Appointment");
const ClinicListing = require("../../models/ClinicListing");
const PartnerCase = require("../../models/PartnerCase");
const { CategoryPricing } = require("../../models/CategoryPricing");
const { buildUtcDateTime } = require("../../utils/bookingTime");
const { generatePartnerCaseNumber } = require("../../utils/idSequence");
const { checkBookingReports } = require("../../utils/bookingReports");
const { snapshotForBooking } = require("../../utils/patientProfile");
const { bookingSourceFor } = require("../../utils/bookingSource");
const { WhiteLabelError } = require("./errors");
const { knownState } = require("./indianStates");

// An expected failure the page shows as is: (HTTP status, stable code, plain message).
const bad = (status, code, msg) => new WhiteLabelError(code, msg, status);

// The wording the two consent boxes show (frontend WhiteLabelBook.jsx). Change this when that wording changes.
const CONSENT_VERSION = "wl-booking-consent-2026-12";
const REASON_MAX = 120;
const PROBLEM_MAX = 1000;
const PROBLEM_MIN = 3;
const OTHER_NAME_MAX = 100;
const OTHER_RELATION_MAX = 50;
const MAX_DAYS_AHEAD = 60;
// The statuses that hold a slot: everything still open.
const OPEN_STATUSES = ["upcoming", "requested", "pending", "assigned", "confirmed"];
// Fallback for the struck-through price when the partner has no override: the general consultation category.
const DEFAULT_PRICE_CATEGORY = "general";
const PRICE_FIELD = { usd: "price", eur: "priceEur", gbp: "priceGbp", inr: "priceInr" };

const ADDRESS_MAX = 300;
// Consultation types (Q7). Video is always offered; the other two only when the partner's `services` include them.
const CONSULTATION_TYPES = ["video", "house-call", "in-clinic"];
const CASE_SERVICE = { video: "teleconsultation", "house-call": "house-call", "in-clinic": "in-clinic" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Letters, digits, spaces and ordinary punctuation; control characters and markup are removed.
const cleanText = (value, max) =>
  String(value == null ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, max + 1);

function validZone(tz) {
  if (typeof tz !== "string" || !tz || tz.length > 64) return "";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "";
  }
}

// "YYYY-MM-DD" for `now` in the given zone.
function dayIn(tz, now = Date.now()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));
  return parts;
}

function addDays(day, n) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

function isRealDay(day) {
  if (!DATE_RE.test(day || "")) return false;
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
};
// 570 -> "9:30 AM", the same format the normal booking form stores.
const label12 = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

// Every slot time of the partner's window, e.g. ["8:00 AM", "8:30 AM", ..., "9:30 PM"].
function slotTimes(config) {
  const { windowStart, windowEnd, slotMinutes } = config.booking;
  const start = toMinutes(windowStart);
  const end = toMinutes(windowEnd);
  const step = Number(slotMinutes) || 30;
  const out = [];
  for (let t = start; t + step <= end; t += step) out.push(label12(t));
  return out;
}

// The fee shown struck through: the partner's override, else the general category's price in the partner's currency.
// { amount: number|null, currency: "inr"|... }. Display only: nothing is charged.
async function listPrice(config) {
  const currency = String(config.priceDisplay?.currency || "inr").toLowerCase();
  if (Number.isFinite(config.priceDisplay?.amount) && config.priceDisplay.amount >= 0) {
    return { amount: config.priceDisplay.amount, currency };
  }
  const row = await CategoryPricing.findOne({ categoryId: DEFAULT_PRICE_CATEGORY }).lean();
  const value = row ? Number(row[PRICE_FIELD[currency] || "price"]) : NaN;
  return { amount: Number.isFinite(value) && value > 0 ? value : null, currency };
}

// How many open requests this partner has per time on one day: { "9:30 AM": 2, ... }.
async function takenOn(partnerId, date, session = null) {
  const rows = await Appointment.aggregate([
    { $match: { "billing.type": "partner", "billing.partner": partnerId, date, status: { $in: OPEN_STATUSES } } },
    { $group: { _id: "$time", n: { $sum: 1 } } },
  ]).session(session);
  return Object.fromEntries(rows.map((r) => [r._id, r.n]));
}

function checkDate(date, tz, now) {
  if (!isRealDay(date)) throw bad(400, "invalid_date", "Choose a valid date.");
  const today = dayIn(tz, now);
  if (date < today) throw bad(400, "invalid_date", "Choose today or a later date.");
  if (date > addDays(today, MAX_DAYS_AHEAD)) throw bad(400, "invalid_date", `Choose a date within the next ${MAX_DAYS_AHEAD} days.`);
}

// The day's slots for the patient: [{ time, available, reason: ""|"passed"|"full" }].
async function getSlots({ partner, config, date, timezone, now = Date.now() }) {
  const tz = validZone(timezone);
  if (!tz) throw bad(400, "invalid_timezone", "Your timezone could not be read. Please reload the page.");
  checkDate(date, tz, now);
  const taken = await takenOn(partner._id, date);
  const max = Number(config.booking.maxPerSlot) || 3;
  const slots = slotTimes(config).map((time) => {
    const at = buildUtcDateTime(date, time, tz);
    if (!at || at.getTime() <= now) return { time, available: false, reason: "passed" };
    if ((taken[time] || 0) >= max) return { time, available: false, reason: "full" };
    return { time, available: true, reason: "" };
  });
  return { date, timezone: tz, slots };
}

function splitName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] || "", lastName: parts.slice(1).join(" ") };
}

// Checks the request body. Returns the clean fields or throws WhiteLabelError(400) with a message for the patient.
function readBookingInput(body = {}, config) {
  // The chosen care tile is the specialty; it must be one of this partner's. The reason defaults to it.
  const specialty = cleanText(body.specialty, 120);
  if (specialty && !config.specialties.includes(specialty)) throw bad(400, "invalid_specialty", "Choose one of the care types shown.");
  const reason = cleanText(body.reason, REASON_MAX) || specialty;
  if (!reason) throw bad(400, "invalid_reason", "Tell us what the consultation is for.");
  if (reason.length > REASON_MAX) throw bad(400, "invalid_reason", `Keep "Consultation for" to ${REASON_MAX} characters.`);
  const problem = String(body.problem == null ? "" : body.problem).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (problem.length < PROBLEM_MIN) throw bad(400, "invalid_problem", `Please describe your symptoms (at least ${PROBLEM_MIN} characters).`);
  if (problem.length > PROBLEM_MAX) throw bad(400, "invalid_problem", `Keep the description to ${PROBLEM_MAX} characters.`);
  const timezone = validZone(body.patientTimezone);
  if (!timezone) throw bad(400, "invalid_timezone", "Your timezone could not be read. Please reload the page.");
  // "As soon as possible": the earliest free slot is picked when the booking is made (see pickAsapSlot).
  const asap = body.asap === true;
  const date = asap ? "" : String(body.date || "");
  const time = asap ? "" : String(body.time || "");
  if (!asap && !slotTimes(config).includes(time)) throw bad(400, "invalid_time", "Choose one of the time slots.");
  let locationState = "";
  if (body.locationState != null && String(body.locationState).trim() !== "") {
    locationState = knownState(body.locationState);
    if (!locationState) throw bad(400, "invalid_state", "Choose the state you are in from the list.");
  }
  let bookedFor = null;
  if (body.forSomeone != null && body.forSomeone !== false) {
    const other = typeof body.forSomeone === "object" ? body.forSomeone : {};
    const name = cleanText(other.name, OTHER_NAME_MAX);
    const relation = cleanText(other.relation, OTHER_RELATION_MAX);
    const age = Number(other.age);
    if (!name || name.length > OTHER_NAME_MAX) throw bad(400, "invalid_patient", "Enter the name of the person the visit is for.");
    if (!Number.isInteger(age) || age < 0 || age > 120) throw bad(400, "invalid_patient", "Enter the age of the person the visit is for (0 to 120).");
    if (!relation || relation.length > OTHER_RELATION_MAX) throw bad(400, "invalid_patient", "Tell us how they are related to you.");
    bookedFor = { name, age, relation };
  }
  const consent = body.consent || {};
  if (consent.telehealth !== true || consent.adult !== true) {
    throw bad(400, "consent_required", "Please tick both consent boxes.");
  }
  const consultationType = body.consultationType == null || body.consultationType === "" ? "video" : String(body.consultationType);
  if (!offeredTypes(config).includes(consultationType)) throw bad(400, "invalid_consultation_type", "That consultation type is not available.");
  let address = "";
  let clinicId = "";
  if (consultationType === "house-call") {
    address = cleanText(body.address, ADDRESS_MAX);
    if (!address) throw bad(400, "invalid_address", "Enter the address for the house call.");
    if (address.length > ADDRESS_MAX) throw bad(400, "invalid_address", `Keep the address to ${ADDRESS_MAX} characters.`);
  }
  if (consultationType === "in-clinic") {
    clinicId = String(body.clinicId || "");
    if (!mongoose.isValidObjectId(clinicId)) throw bad(400, "invalid_clinic", "Choose a clinic.");
  }
  return { reason, specialty, problem, timezone, asap, date, time, locationState, bookedFor, medicalReports: body.medicalReports, consultationType, address, clinicId };
}

// The types this partner offers, video first.
function offeredTypes(config) {
  const enabled = Array.isArray(config.services) ? config.services : [];
  return CONSULTATION_TYPES.filter((t) => t === "video" || enabled.includes(t));
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Clinics a patient may pick: listed clinics in one city (case-insensitive, exact), not closed. Only the name, city
// and address leave the server; the contact person, email and phone of the listing stay internal.
async function clinicsIn(city) {
  const name = cleanText(city, 100);
  if (!name) return [];
  const rows = await ClinicListing.find({ city: new RegExp(`^${escapeRegex(name)}$`, "i"), status: { $ne: "closed" } })
    .select("clinicName city address")
    .sort({ clinicName: 1 })
    .limit(100)
    .lean();
  return rows.map((c) => ({ id: String(c._id), name: c.clinicName || "", city: c.city || "", address: c.address || "" }));
}

// The visit details stored on the appointment, or undefined for video. Throws when the clinic does not exist.
async function visitFor(input) {
  if (input.consultationType === "house-call") return { address: input.address };
  if (input.consultationType !== "in-clinic") return undefined;
  const clinic = await ClinicListing.findOne({ _id: input.clinicId, status: { $ne: "closed" } }).select("clinicName city address").lean();
  if (!clinic) throw bad(400, "invalid_clinic", "That clinic is not available. Choose another one.");
  return { clinicId: clinic._id, clinicName: clinic.clinicName || "", clinicAddress: clinic.address || "", city: clinic.city || "" };
}

// The earliest slot that is free right now: today's, else tomorrow's. { date, time } or throws.
async function pickAsapSlot({ partner, config, timezone, now }) {
  const today = dayIn(timezone, now);
  for (const date of [today, addDays(today, 1)]) {
    const { slots } = await getSlots({ partner, config, date, timezone, now });
    const free = slots.find((s) => s.available);
    if (free) return { date, time: free.time };
  }
  throw bad(409, "slot_unavailable", "No time is free right now. Please pick a time instead.");
}

// The first note on the partner case: where the request came from, and the details an admin needs to match a doctor.
function bookingNote(input) {
  const parts = ["Booking request from the white label page."];
  if (input.specialty) parts.push(`Care type: ${input.specialty}.`);
  if (input.locationState) parts.push(`Patient is in ${input.locationState}.`);
  if (input.asap) parts.push("Asked for the earliest time (as soon as possible).");
  if (input.bookedFor) parts.push(`Visit is for someone else on the policy: ${input.bookedFor.relation}, age ${input.bookedFor.age}.`);
  return parts.join(" ");
}

// Creates the booking. Returns { appointment, partnerCase, warning }. `req` is only read for the booking source.
async function createBooking({ req, partner, config, user, body, now = Date.now() }) {
  const input = readBookingInput(body, config);
  if (input.asap) Object.assign(input, await pickAsapSlot({ partner, config, timezone: input.timezone, now }));
  checkDate(input.date, input.timezone, now);
  const at = buildUtcDateTime(input.date, input.time, input.timezone);
  if (!at || at.getTime() <= now) throw bad(409, "slot_unavailable", "That time has passed. Choose another slot.");

  const visit = await visitFor(input);
  const checkedReports = await checkBookingReports(input.medicalReports, { userId: user._id });
  const caseNumber = await generatePartnerCaseNumber();
  const appointmentId = new mongoose.Types.ObjectId();
  const caseId = new mongoose.Types.ObjectId();
  const bookedAt = new Date(now);
  const policyNumber = user.whiteLabel?.policyNumber || "";
  const names = splitName(user.name);
  const max = Number(config.booking.maxPerSlot) || 3;

  let appointment;
  let partnerCase;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const taken = await takenOn(partner._id, input.date, session);
      if ((taken[input.time] || 0) >= max) throw bad(409, "slot_unavailable", "That slot has just filled up. Choose another time.");

      [appointment] = await Appointment.create(
        [
          {
            _id: appointmentId,
            patientId: user._id,
            doctorId: null,
            date: input.date,
            time: input.time,
            appointmentDateTimeUtc: at,
            bookedAt,
            patientTimezone: input.timezone,
            problem: input.problem,
            category: "",
            specialty: input.specialty,
            condition: input.reason,
            consultationType: input.consultationType,
            ...(visit ? { visit } : {}),
            consultationPrice: 0,
            patientState: input.locationState,
            asap: input.asap,
            ...(input.bookedFor ? { bookedFor: input.bookedFor } : {}),
            patientDetails: {
              ...(input.bookedFor ? splitName(input.bookedFor.name) : names),
              email: user.contactEmail || "",
              phone: user.mobile || "",
              dob: input.bookedFor ? "" : user.dob || "",
              gender: input.bookedFor ? "" : user.gender || "",
            },
            ...snapshotForBooking(user, { kind: "white-label booking", patientId: user._id, at: bookedAt }),
            // The member's age and sex are not the patient's when the visit is for someone else.
            ...(input.bookedFor ? { patientAgeAtBooking: input.bookedFor.age, patientSexAtBooking: "" } : {}),
            medicalReports: checkedReports.kept,
            reportsUnverified: checkedReports.unverified,
            reportsUnverifiedAt: checkedReports.unverified.length ? bookedAt : null,
            status: "pending",
            paymentStatus: "unpaid",
            paymentGateway: "",
            paymentAmount: 0,
            paymentCurrency: ["usd", "eur", "gbp", "inr"].includes(config.priceDisplay?.currency) ? config.priceDisplay.currency : "inr",
            source: bookingSourceFor(req),
            billing: { type: "partner", partner: partner._id, partnerCase: caseId },
            consent: { telehealth: true, adult: true, version: CONSENT_VERSION, acceptedAt: bookedAt },
          },
        ],
        { session }
      );

      [partnerCase] = await PartnerCase.create(
        [
          {
            _id: caseId,
            caseNumber,
            partner: partner._id,
            submittedBy: user._id,
            source: "white-label",
            externalId: user.externalId || "",
            policyNumber,
            serviceType: CASE_SERVICE[input.consultationType],
            preferredDate: input.date,
            preferredTime: input.time,
            patient: {
              name: input.bookedFor ? input.bookedFor.name : user.name || "Patient",
              dob: input.bookedFor ? "" : user.dob || "",
              gender: input.bookedFor ? "" : user.gender || "",
              phone: user.mobile || "",
              policyId: policyNumber,
              complaint: input.reason,
            },
            location: {
              country: user.country || "",
              state: input.locationState,
              clinicName: visit?.clinicName || "",
              address: visit ? visit.address || visit.clinicAddress || "" : user.city || "",
            },
            attachments: checkedReports.kept.map((r) => ({ name: r.name || "", key: r.key || "", url: "", type: r.type || "", size: r.size ? String(r.size) : "" })),
            status: "submitted",
            linkedAppointment: appointmentId,
            statusHistory: [{ status: "submitted", at: bookedAt, byId: user._id, byName: user.name || "", byRole: "white-label" }],
            messages: [{ body: bookingNote(input), authorRole: "system", createdAt: bookedAt }],
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  return { appointment, partnerCase, checkedReports };
}

module.exports = {
  CONSENT_VERSION,
  REASON_MAX,
  PROBLEM_MAX,
  PROBLEM_MIN,
  OPEN_STATUSES,
  slotTimes,
  listPrice,
  getSlots,
  createBooking,
  readBookingInput,
  dayIn,
  offeredTypes,
  clinicsIn,
  CONSULTATION_TYPES,
  ADDRESS_MAX,
};
