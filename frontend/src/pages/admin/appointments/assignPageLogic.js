// Plain logic for the full-page Assign / Alternate doctor screen (AdminAssignDoctor.jsx): no React, tested with
// `node --test` (see assignPageLogic.test.mjs). The ranking code is the old page's, unchanged.

// ── Coming from and going back to the Appointments list ──────────────────────

const LIST_PATH = "/admin-dashboard/appointments";
import { WHITE_LABEL_CASES_NAME, WHITE_LABEL_CASES_PATH } from "../caseListKinds.js";

// White label bookings are handled from White Label Cases (its Assign button opens this same assign page); saving goes back
// to the page the admin came from.
// "cases" is the list kind in ?list=; only white label rows ever carry it.
const LIST_PATHS = { cases: WHITE_LABEL_CASES_PATH };
const LIST_KEYS = ["tab", "hideTesting", "page", "partner", "status", "urgency", "q"];
// The case lists' search text: letters, digits, spaces and . @ _ ' - only, up to 80 characters.
const SEARCH_TEXT = /^[\p{L}\p{N} .@_'-]{1,80}$/u;

// The list's own URL query (tab, Hide testing, page; status and urgency for the case lists), copied to the assign page as ?from=..., so saving goes back to the
// same tab and page. Only the listed keys are kept, whatever the address says.
export function safeListQuery(raw) {
  const incoming = new URLSearchParams(String(raw || "").replace(/^\?/, ""));
  const kept = new URLSearchParams();
  for (const key of LIST_KEYS) {
    const value = incoming.get(key);
    if (value && (key === "q" ? SEARCH_TEXT.test(value) : /^[a-z0-9-]{1,24}$/i.test(value))) kept.set(key, value);
  }
  return kept.toString();
}

// Which list the assign page came from: "cases" (White Label Cases) or "" for Appointments. Anything else is ignored.
const listKind = (value) => (Object.hasOwn(LIST_PATHS, value) ? value : "");

// Which list a booking belongs to: "cases" (White Label Cases) for every white label booking, whatever the visit type, or ""
// (Appointments) for every other booking. Reads either a list row (covered) or an appointment record (billing.type).
export function listKindOf(booking) {
  return booking?.covered || booking?.billing?.type === "partner" ? "cases" : "";
}

// The list page a kind goes back to (Appointments for "") and the sidebar entry that stays highlighted on its detail pages.
export const listPathOf = (kind) => LIST_PATHS[listKind(kind)] || LIST_PATH;

// The list's name, as the menu and the Back link say it.
export const listLabelOf = (kind) => ({ cases: WHITE_LABEL_CASES_NAME })[listKind(kind)] || "Appointments";

// Back to the list for this booking: its own list, keeping the tab, page and filters the admin came from. When the booking
// is not known yet the `list` in the address decides.
export function listUrlFor(raw, booking) {
  return booking ? listUrlForKind(raw, listKindOf(booking)) : listUrl(raw);
}

// The same, when the kind is already known ("house", "clinic" or "").
export function listUrlForKind(raw, kind) {
  const path = listPathOf(kind);
  const query = safeListQuery(raw);
  return query ? `${path}?${query}` : path;
}

export const listUrl = (raw) => {
  const incoming = new URLSearchParams(String(raw || "").replace(/^\?/, ""));
  const path = LIST_PATHS[listKind(incoming.get("list"))] || LIST_PATH;
  const query = safeListQuery(raw);
  return query ? `${path}?${query}` : path;
};

// The link from a list row to its assign page; listSearch is the list's current location.search.
// `list` is "cases" (back goes to White Label Cases), "" for Appointments.
export const assignUrl = (id, listSearch, list = "") => {
  const query = new URLSearchParams(safeListQuery(listSearch));
  if (listKind(list)) query.set("list", list);
  const from = query.toString();
  return `${LIST_PATH}/${id}/assign${from ? `?from=${encodeURIComponent(from)}` : ""}`;
};

// The link from a list row to the booking's details page (/admin-dashboard/appointments/:id). The list's own address query
// travels as ?from=..., the same as for the assign page, so Back there restores the list's status, page and search.
export const detailsUrl = (id, listSearch, list = "") => {
  const query = new URLSearchParams(safeListQuery(listSearch));
  if (listKind(list)) query.set("list", list);
  const from = query.toString();
  return `${LIST_PATH}/${id}${from ? `?from=${encodeURIComponent(from)}` : ""}`;
};

// ── The old page's ranking ───────────────────────────────────────────────────

export function normalize(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function includesToken(source, target) {
  const a = normalize(source);
  const b = normalize(target);
  return Boolean(a && b && (a.includes(b) || b.includes(a)));
}

function uniqueValues(values) {
  return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];
}

export function doctorDisplayName(name) {
  const cleanName = String(name || "").trim();
  if (!cleanName) return "Doctor";
  return cleanName.toLowerCase().startsWith("dr.") ? cleanName : `Dr. ${cleanName}`;
}

function getLicenseCountries(doctor) {
  return uniqueValues([
    doctor.licenseCountry,
    doctor.medicalLicenseCountry,
    doctor.registrationCountry,
    doctor.country,
    ...(Array.isArray(doctor.internationalLicenses) ? doctor.internationalLicenses : []),
  ]);
}

// `fit` = { specialty, category, condition, country } of the booking.
export function scoreDoctor(doctor, fit) {
  const licenseCountries = getLicenseCountries(doctor);
  const priority = {
    specialty: includesToken(doctor.specialty, fit.specialty),
    country: includesToken(doctor.country, fit.country),
    licenseCountry: licenseCountries.some((country) => includesToken(country, fit.country)),
  };
  let secondaryScore = 0;

  if (includesToken(doctor.subSpecialty, fit.specialty)) secondaryScore += 40;
  if (includesToken(doctor.specialty, fit.category) || includesToken(doctor.about, fit.category)) secondaryScore += 25;
  if (includesToken(doctor.about, fit.condition) || includesToken(doctor.subSpecialty, fit.condition)) secondaryScore += 20;
  if (Number(doctor.experience) >= 10) secondaryScore += 5;

  const score = (priority.specialty ? 1000 : 0) + (priority.country ? 100 : 0) + (priority.licenseCountry ? 10 : 0) + secondaryScore / 100;
  return { score, priority, secondaryScore };
}

// ── Search ───────────────────────────────────────────────────────────────────

// Lowercase, accents removed, punctuation and runs of spaces collapsed to single spaces ("Dr.  José" -> "dr jose").
export function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}@]+/gu, " ")
    .trim();
}

const digitsOf = (value) => String(value || "").replace(/\D/g, "");

// The words of a search: "Dr" / "Dr." is dropped (every name has it), so "dr smith" and "smith" are the same search and a lone "dr" shows everyone.
function searchWords(query) {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  return words[0] === "dr" ? words.slice(1) : words;
}

// Does the doctor match the admin's search? Every word must be found somewhere (name, email, doctor ID, specialty,
// place, licences), in any order, as a partial match. A word that is mostly digits ("+91 98765 43210") is also
// compared against the phone number by digits only, so spaces, dashes and the country code don't matter.
// Shared by the Assign doctor page for both kinds of booking.
export function matchesDoctorSearch(doctor, query) {
  const words = searchWords(query);
  if (!words.length) return true;
  const haystack = normalizeSearch(
    [
      String(doctor.name || "").replace(/^\s*dr\.?\s+/i, ""),
      doctor.email,
      doctor.doctorId,
      doctor.specialty,
      doctor.subSpecialty,
      doctor.city,
      doctor.state,
      doctor.country,
      ...(Array.isArray(doctor.internationalLicenses) ? doctor.internationalLicenses : []),
    ]
      .filter(Boolean)
      .join(" "),
  );
  const phoneDigits = digitsOf(doctor.phoneNumber);
  const fullPhoneDigits = digitsOf(doctor.countryCode) + phoneDigits;
  // The whole query typed as a phone number: "+91 98765-43210" is one search, not three words.
  const queryDigits = digitsOf(query);
  const looksLikePhone = queryDigits.length >= 3 && !/[\p{L}@]/u.test(String(query));
  if (looksLikePhone && phoneDigits && (fullPhoneDigits.includes(queryDigits) || phoneDigits.includes(queryDigits))) return true;
  return words.every((word) => haystack.includes(word) || (/^\d+$/.test(word) && word.length >= 3 && phoneDigits.includes(word)));
}

// The approved doctors that match the search, best fit first (specialty, then country, then licence country, then
// clinical fit, then name).
export function rankDoctors(doctors, fit, query) {
  return (Array.isArray(doctors) ? doctors : [])
    .map((doctor) => {
      const match = scoreDoctor(doctor, fit);
      return { ...doctor, matchPriority: match.priority, matchSecondaryScore: match.secondaryScore };
    })
    .filter((doctor) => matchesDoctorSearch(doctor, query))
    .sort((a, b) => {
      const priorityCompare =
        Number(b.matchPriority?.specialty) - Number(a.matchPriority?.specialty) ||
        Number(b.matchPriority?.country) - Number(a.matchPriority?.country) ||
        Number(b.matchPriority?.licenseCountry) - Number(a.matchPriority?.licenseCountry);
      return priorityCompare || b.matchSecondaryScore - a.matchSecondaryScore || String(a.name).localeCompare(String(b.name));
    });
}

// ── One view of a booking, whichever kind ────────────────────────────────────

// `row` is the booking from GET /api/admin/bookings/:id; `appointment` is GET /api/appointments/:id (regular
// appointments, as the old page used it); `detail` is what the same bookings endpoint adds for a category
// consultation (what the old category page used).
export function buildView(row, appointment, detail) {
  const hasDoctor = Boolean(row.doctorName);
  const base = {
    kind: row.kind,
    listKind: listKindOf(row),
    status: row.status,
    closed: row.status === "complete" || row.status === "cancelled",
    hasDoctor,
    currentDoctorName: row.doctorName || "",
    originalDoctorName: row.originalDoctorName || "",
    patientName: row.patient?.name || "",
  };

  if (row.kind === "category") {
    const d = detail || {};
    const flexible = d.appointmentType === "FLEXIBLE_TIME";
    return {
      ...base,
      country: row.patient?.country || "",
      concern: d.concern || "",
      severity: d.severity || "",
      supportType: d.supportType || "",
      urgency: d.urgency || "",
      timeWindow: d.timeWindow || "",
      date: d.date || "",
      slotText: (flexible ? d.slot : d.assignedSlot) || "",
      // Same rule as the server: a Next Available booking has no time until the admin gives one.
      needsTime: !hasDoctor && !flexible,
      initialTime: d.assignedSlot || "",
      currentEnrollmentId: d.assignedDoctorId ? String(d.assignedDoctorId) : "",
      currentDoctorMongoId: "",
      fit: { specialty: d.specialtyName, category: d.categoryName, condition: d.conditionName || d.serviceName, country: row.patient?.country },
    };
  }

  const a = appointment || {};
  const country = a.patientId?.country || a.country || row.patient?.country || "";
  return {
    ...base,
    patientName: a.patientId?.name || base.patientName,
    country,
    category: a.category || "",
    specialty: a.specialty || "",
    // A white label booking has no specialty until the admin picks one here.
    covered: row.covered || null,
    needsSpecialty: Boolean(row.covered && !row.covered.specialty && !hasDoctor),
    // A covered clinic visit: the admin picks the clinic here (the patient does not). Required when assigning.
    isClinicVisit: row.covered?.consultationType === "in-clinic",
    needsClinic: Boolean(row.covered?.consultationType === "in-clinic" && !row.covered?.visit?.clinicName && !hasDoctor),
    condition: a.condition || "",
    date: a.date || "",
    time: a.time || "",
    needsTime: false,
    initialTime: "",
    currentEnrollmentId: "",
    currentDoctorMongoId: a.doctorId?._id ? String(a.doctorId._id) : "",
    fit: { specialty: a.specialty, category: a.category, condition: a.condition, country },
  };
}

// Is this doctor the booking's current one? (The approved list gives each doctor's enrollment id and Mongo doctor id.)
export function isCurrentDoctor(doctor, view) {
  if (!view.hasDoctor) return false;
  if (view.kind === "category") return Boolean(view.currentEnrollmentId) && String(doctor.id) === view.currentEnrollmentId;
  return Boolean(view.currentDoctorMongoId) && String(doctor.mongoId || "") === view.currentDoctorMongoId;
}

// The message the toast shows after saving.
export const savedMessage = (action, originalDoctorName) =>
  ({
    assign: "Doctor assigned. They need to confirm the booking.",
    alternate: "Doctor changed. The new doctor needs to confirm the booking.",
    revert: `The booking is back with ${originalDoctorName || "the original doctor"}. They need to confirm it.`,
  })[action];

// The clinic part of an assign / alternate request for a covered clinic visit, from the page's clinic field:
// { mode: "list" | "typed", clinicId, name, address }. Returns { clinic } to send, {} when nothing is chosen, or
// { error } when the choice is incomplete.
export function clinicChoice(field) {
  if (!field) return {};
  if (field.mode === "list") return field.clinicId ? { clinic: { clinicId: field.clinicId } } : {};
  const name = String(field.name || "").trim();
  const address = String(field.address || "").trim();
  if (!name && !address) return {};
  if (!name || !address) return { error: "Enter both the clinic name and its address." };
  return { clinic: { clinicName: name, clinicAddress: address } };
}
