// Pure helpers for the admin "View Profile" page (no React). Kept apart so they can be unit tested.
import { Country } from "country-state-city";
import { licenceIso, licencePlaces, stateName } from "../doctors/enrollment/fieldRules.js";
import { feeBreakdown } from "../../utils/doctorFee.js";
import { offsetMinutes, offsetText } from "../../utils/timezones.js";

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const REFERRAL_LABELS = {
  indeed: "Indeed",
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  ai: "AI (ChatGPT, Claude, etc.)",
  google: "Google",
  others: "Others",
  referral: "Referral",
  online_search: "Online search",
  social_media: "Social media",
  colleague: "Colleague",
};

const text = (value) => (value === undefined || value === null ? "" : String(value).trim());
export const isFilled = (value) => (Array.isArray(value) ? value.some((item) => text(item)) : text(value) !== "");

// ── Names from codes ────────────────────────────────────────────────────────────
// The record holds an ISO country code, or a name from older forms.
export const getCountryName = (isoCode) => {
  const code = text(isoCode);
  if (!code) return "";
  return Country.getCountryByCode(code)?.name || code;
};
// The record holds a state code, or a name from older forms.
export const getStateName = (state, country) => stateName(country, state);

// ── Dates ───────────────────────────────────────────────────────────────────────
export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;
// Calendar day of a stored date, read in UTC so it never shifts with the viewer's timezone.
function calendarDay(value) {
  if (!value) return null;
  const raw = value instanceof Date ? (Number.isNaN(value.getTime()) ? "" : value.toISOString()) : text(value);
  const iso = ISO_DAY.exec(raw);
  if (iso) {
    const [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    const check = new Date(Date.UTC(y, m - 1, d));
    if (check.getUTCFullYear() === y && check.getUTCMonth() === m - 1 && check.getUTCDate() === d) return { y, m, d };
    return null;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return { y: parsed.getUTCFullYear(), m: parsed.getUTCMonth() + 1, d: parsed.getUTCDate() };
}

export function formatDay(value) {
  const day = calendarDay(value);
  if (!day) return "";
  return new Date(Date.UTC(day.y, day.m - 1, day.d)).toLocaleDateString(undefined, {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  });
}

// Date of birth text and age. A value that is not a plain date is shown as typed, without an age.
export function describeDob(dob, now = new Date()) {
  const raw = text(dob);
  if (!raw) return { text: "", age: null };
  const day = ISO_DAY.test(raw) ? calendarDay(raw) : null;
  if (!day) return { text: raw, age: null };
  const today = { y: now.getUTCFullYear(), m: now.getUTCMonth() + 1, d: now.getUTCDate() };
  let age = today.y - day.y;
  if (today.m < day.m || (today.m === day.m && today.d < day.d)) age -= 1;
  return { text: formatDay(raw), age: age >= 0 && age < 130 ? age : null };
}

// Valid / Expired for a licence expiry date, by calendar day (a licence is valid through its expiry day).
export function licenceStatus(expiry, now = new Date()) {
  const day = calendarDay(expiry);
  if (!day) return { text: "", state: null, label: "" };
  const end = Date.UTC(day.y, day.m - 1, day.d);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const days = Math.round((end - today) / 86400000);
  if (days < 0) return { text: formatDay(expiry), state: "expired", label: "Expired" };
  let left;
  if (days >= 730) left = `${Math.floor(days / 365)} yrs left`;
  else if (days >= 365) left = "1 yr left";
  else if (days >= 60) left = `${Math.floor(days / 30)} mo left`;
  else if (days === 0) left = "expires today";
  else left = `${days} day${days === 1 ? "" : "s"} left`;
  return { text: formatDay(expiry), state: "valid", label: `Valid · ${left}` };
}

// ── Fees ────────────────────────────────────────────────────────────────────────
export function formatMoney(amount, currency) {
  const code = text(currency).toUpperCase() || "USD";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: code }).format(amount);
  } catch {
    return `${code} ${Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}

// consultantFees is always the patient-facing price. No fee (or 0) shows nothing.
export function describeFee(enrollment) {
  const price = Number(enrollment?.consultantFees);
  if (!Number.isFinite(price) || price <= 0) return null;
  const split = feeBreakdown("patient", price);
  if (!split) return null;
  const currency = text(enrollment.feeCurrency) || "USD";
  return {
    currency,
    patient: formatMoney(split.patient, currency),
    doctor: formatMoney(split.doctor, currency),
    platform: formatMoney(split.platform, currency),
  };
}
// A service fee as the doctor entered it ("USD 150.00"); nothing when there is none.
export function describeServiceFee(amount, currency) {
  const price = Number(amount);
  if (amount === null || amount === undefined || amount === "" || !Number.isFinite(price) || price <= 0) return "";
  return formatMoney(price, text(currency) || "USD");
}
export const feeModeLabel = (mode) => (mode === "doctor" ? "Doctor's share" : "Patient-facing price");

// ── Registration number vs NPI ──────────────────────────────────────────────────
// The wizard keeps the registration number in medicalRegistrationNumber (and copies it to medicalLicense).
// The old form kept the NPI there and the licence number in medicalLicense.
export function splitRegistration(enrollment) {
  const license = text(enrollment?.medicalLicense);
  const number = text(enrollment?.medicalRegistrationNumber);
  if (license && number && license !== number) return { registration: license, npi: number };
  if (license && license === number) return { registration: license, npi: "" };
  if (enrollment?.onboardingVersion === 2) return { registration: number || license, npi: "" };
  return { registration: license, npi: number };
}

// ── Weekly schedule (old form) ──────────────────────────────────────────────────
// Only days that are switched on count. An all-off week is the empty placeholder some saves wrote.
export function weeklyScheduleChips(availability) {
  if (!availability || typeof availability !== "object") return [];
  const days = DAY_NAMES.map((name) => {
    const entry = availability[name] || availability[name.slice(0, 3)];
    return entry ? { name, entry } : null;
  }).filter(Boolean);
  if (!days.some(({ entry }) => entry.enabled === true)) return [];
  return days.map(({ name, entry }) => {
    const short = name.slice(0, 3);
    if (entry.enabled !== true) return { day: short, text: `${short} off`, on: false };
    const blocks = (Array.isArray(entry.blocks) ? entry.blocks : []).filter((b) => b && (b.start || b.end));
    return { day: short, text: blocks.length ? `${short} ${blocks.map((b) => `${b.start}–${b.end}`).join(", ")}` : `${short} on`, on: true };
  });
}

// ── Earlier enrollment details (old form) ───────────────────────────────────────
// Returns the groups to show, empty fields left out. No groups: the section is not rendered.
// The six fields the wizard now asks for. Old records kept the NPI in the registration number.
export function licenceDetails(enrollment) {
  const e = enrollment || {};
  const list = (v) => (Array.isArray(v) ? v.filter(isFilled) : []);
  return {
    npi: text(e.npiNumber) || splitRegistration(e).npi,
    states: list(e.licensedStates).map((st) => getStateName(st, "US")).join(", "),
    countries: list(e.internationalLicenses).map((c) => getCountryName(c) || c).join(", "),
    subSpecialization: text(e.subSpecialization),
  };
}

export function earlierDetails(enrollment) {
  const e = enrollment || {};
  const keep = (rows) => rows.filter((row) => isFilled(row.value) || row.doc);
  const professional = keep([
    { label: "Medical school", value: text(e.medicalSchool) },
    { label: "Graduation year", value: text(e.registrationYear) },
    { label: "Consultation mode", value: text(e.consultationMode) },
  ]);
  const clinic = keep([
    { label: "Clinic name", value: text(e.clinicName) },
    { label: "Clinic address", value: text(e.clinicAddress), wide: true },
  ]);
  const schedule = weeklyScheduleChips(e.availability);
  const payout = keep([
    { label: "SWIFT / BIC", value: text(e.ifscCode) },
    { label: "PayPal ID", value: text(e.paypalId) },
    { label: "Payout email", value: text(e.payoutEmail) },
  ]);
  const groups = [];
  if (professional.length) groups.push({ key: "professional", title: "Professional", rows: professional });
  if (clinic.length) groups.push({ key: "clinic", title: "Clinic", rows: clinic });
  if (schedule.length) groups.push({ key: "schedule", title: "Weekly schedule", chips: schedule });
  if (payout.length) groups.push({ key: "payout", title: "Payout & documents", rows: payout });
  return groups;
}
export const hasEarlierDetails = (enrollment) => earlierDetails(enrollment).length > 0;

// ── Step badges ─────────────────────────────────────────────────────────────────
export const STEP_STATUS_LABEL = { completed: "Completed", filled: "Filled", not_filled: "Not filled" };
// stepStatus comes from the API. Without it (an older response) every step reads "Not filled".
export function stepInfo(stepStatus, key) {
  const step = stepStatus?.steps?.find((s) => s.key === key);
  const mandatory = step ? step.mandatory : key === "identity" || key === "licence";
  const status = step?.status || "not_filled";
  return { mandatory, status, statusLabel: STEP_STATUS_LABEL[status] || STEP_STATUS_LABEL.not_filled };
}

// ── Header ──────────────────────────────────────────────────────────────────────
// "Submitted", "Resubmitted" (only when it differs from the first), "Enrolled", "Last updated".
export function headerDates(enrollment) {
  const e = enrollment || {};
  const same = (a, b) => a && b && Math.abs(new Date(a).getTime() - new Date(b).getTime()) < 1000;
  const items = [];
  items.push({ key: "submitted", label: "Submitted", value: formatDateTime(e.submittedAt) || "—" });
  if (e.lastSubmittedAt && e.submittedAt && !same(e.lastSubmittedAt, e.submittedAt)) {
    items.push({ key: "resubmitted", label: "Resubmitted", value: formatDateTime(e.lastSubmittedAt) || "—" });
  }
  items.push({ key: "enrolled", label: "Enrolled", value: formatDateTime(e.createdAt) || "—" });
  items.push({ key: "updated", label: "Last updated", value: formatDateTime(e.updatedAt) || "—" });
  return items;
}

export function headerSubtitle(e) {
  const place = [text(e.city), getStateName(e.state, e.country), getCountryName(e.country)].filter(Boolean).join(", ");
  const years = Number(e.experience) > 0 ? `${Number(e.experience)} year${Number(e.experience) === 1 ? "" : "s"} experience` : "";
  return [text(e.specialization), years, place].filter(Boolean).join(" · ");
}

// ── Staged changes: a value as readable text, never "[object Object]" ───────────
const describePart = (item) => {
  if (item === undefined || item === null) return "";
  if (typeof item !== "object") return String(item);
  if (Array.isArray(item)) return item.map(describePart).filter(Boolean).join(", ");
  return Object.entries(item)
    .map(([key, value]) => [key, describePart(value)])
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}: ${value}`)
    .join(" · ");
};
export function describeChangeValue(value) {
  if (value === undefined || value === null || value === "") return "—";
  return describePart(value) || "—";
}

// ── Licence documents of the listed US states and countries ─────────────────────
const placeName = (kind, name) => (kind === "us_state" ? getStateName(name, "US") : getCountryName(name)) || name;
const fileLabel = (file) => {
  const last = text(file).split("?")[0].split("/").pop() || "";
  try { return decodeURIComponent(last); } catch { return last; }
};
const fileOfPlace = (list, kind, iso) => {
  const entry = (Array.isArray(list) ? list : []).find((item) => item && item.kind === kind && licenceIso(kind, item.name) === iso);
  return entry ? text(entry.file) : "";
};

// One row for every listed state and country: its document, or "missing". A US state of a doctor who is not
// registered in the US is not asked for (that is "not_required") and never counts as missing.
export function licenceDocuments(enrollment) {
  const e = enrollment || {};
  const asked = new Set(licencePlaces(e).map(({ kind, name }) => `${kind}:${name}`));
  return licencePlaces(e, { anyCountry: true }).map(({ kind, name }) => {
    const file = fileOfPlace(e.additionalLicences, kind, name);
    let status = "not_required";
    if (file) status = "uploaded";
    else if (asked.has(`${kind}:${name}`)) status = "missing";
    return { kind, name, label: placeName(kind, name), file, fileName: fileLabel(file), status };
  });
}

// The rows of a staged "additionalLicences" change: what is uploaded after it, and what it takes away.
export function licenceChangeRows(change) {
  const entries = (value) => (Array.isArray(value) ? value : []).filter((item) => item && item.kind && licenceIso(item.kind, item.name));
  const key = (item) => `${item.kind}:${licenceIso(item.kind, item.name)}`;
  const after = entries(change?.newValue);
  const afterKeys = new Set(after.map(key));
  const row = (item, state) => {
    const name = licenceIso(item.kind, item.name);
    return { key: `${key(item)}:${state}`, kind: item.kind, name, label: placeName(item.kind, name), file: text(item.file), fileName: fileLabel(item.file), state };
  };
  return [
    ...after.map((item) => row(item, "uploaded")),
    ...entries(change?.previousValue).filter((item) => !afterKeys.has(key(item))).map((item) => row(item, "removed")),
  ];
}

// ── View page v3: pieces of the new layout ──────────────────────────────────────
const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// "09:00-17:00" (or with an en dash) as { start: "09:00 AM", end: "05:00 PM", length: "8 hours a day" }; null when it is not that shape.
export function describeHours(value) {
  const match = /^\s*(\d{1,2}):(\d{2})\s*[-\u2013\u2014]\s*(\d{1,2}):(\d{2})\s*$/.exec(text(value));
  if (!match) return null;
  const [h1, m1, h2, m2] = match.slice(1).map(Number);
  if (h1 > 23 || h2 > 23 || m1 > 59 || m2 > 59) return null;
  const clock = (h, m) => `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  const minutes = h2 * 60 + m2 - (h1 * 60 + m1);
  let length = "";
  if (minutes > 0) {
    const hours = Math.round((minutes / 60) * 100) / 100;
    length = `${hours} hour${hours === 1 ? "" : "s"} a day`;
  }
  return { start: clock(h1, m1), end: clock(h2, m2), length };
}

// "Mon, Tue, Fri" or "Mon–Fri" as the seven day chips, the chosen ones on; null when the text is not days.
export function dayChips(value) {
  const raw = text(value);
  if (!raw) return null;
  const on = new Set();
  for (const part of raw.split(/\s*,\s*/)) {
    const range = /^([A-Za-z]{3})\s*[-\u2013\u2014]\s*([A-Za-z]{3})$/.exec(part);
    const norm = (d) => SHORT_DAYS.find((x) => x.toLowerCase() === d.toLowerCase());
    if (range && norm(range[1]) && norm(range[2])) {
      let i = SHORT_DAYS.indexOf(norm(range[1]));
      const end = SHORT_DAYS.indexOf(norm(range[2]));
      for (let guard = 0; guard < 8; guard += 1) {
        on.add(SHORT_DAYS[i]);
        if (i === end) break;
        i = (i + 1) % 7;
      }
    } else if (norm(part)) on.add(norm(part));
    else return null;
  }
  return SHORT_DAYS.map((day) => ({ day, on: on.has(day) }));
}

// "UTC-05:00" for a zone; "" when the browser does not know it.
export function zoneOffset(zone) {
  const name = text(zone).replace(/\s+\([^()]*\)$/, "");
  if (!name) return "";
  const minutes = offsetMinutes(name);
  return minutes === null ? "" : offsetText(minutes);
}

export const priceEnteredAs = (mode) => (mode === "doctor" ? "Doctor's share" : "Total price (patient pays)");

// The five steps of the progress strip: done when the step is completed or filled.
const STRIP = [["identity", "Personal"], ["licence", "Licence"], ["professional", "Professional"], ["availability", "Availability"], ["payout", "Payout"]];
export function progressStrip(stepStatus) {
  return STRIP.map(([key, label]) => ({ key, label, done: ["completed", "filled"].includes(stepInfo(stepStatus, key).status) }));
}

// The rows of the old-form section; empty ones are left out. The account number is never part of it (the Payout step
// shows it masked, with a superadmin-only Reveal).
export function earlierRows(enrollment) {
  const e = enrollment || {};
  return [
    { label: "Medical school", value: text(e.medicalSchool) },
    { label: "Graduation year", value: text(e.registrationYear) },
    { label: "Consultation mode", value: text(e.consultationMode) },
    { label: "Payout email", value: text(e.payoutEmail) },
    { label: "Clinic name", value: text(e.clinicName) },
    { label: "Clinic address", value: text(e.clinicAddress), wide: true },
    { label: "SWIFT / BIC", value: text(e.ifscCode) },
    { label: "PayPal ID", value: text(e.paypalId) },
  ].filter((row) => row.value);
}
// The old weekly schedule as chips; [] when no day is switched on.
export const earlierSchedule = (enrollment) => weeklyScheduleChips(enrollment?.availability);

// The note under the licence rows: which places have no document yet. null when none is missing.
export function missingLicenceNote(rows) {
  const missing = (Array.isArray(rows) ? rows : []).filter((row) => row.status === "missing");
  if (!missing.length) return null;
  const names = missing.map((row) => row.label).join(", ");
  return `${missing.length} licence${missing.length === 1 ? " is" : "s are"} missing (${names}). Approve is blocked until ${missing.length === 1 ? "it is" : "they are"} uploaded. Doctors listed in a state without US registration show "Not required".`;
}

// A file as the page names it: its name, and "· image" for a picture.
export const fileNameOf = (value) => {
  const last = text(value).split("?")[0].split("/").pop() || "";
  try { return decodeURIComponent(last); } catch { return last; }
};
