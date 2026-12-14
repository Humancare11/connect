// The "Virtual visit" steps of the white label page, as plain functions (no React) so they can be tested with
// `node --test` (visitFlow.test.mjs). The page keeps one `draft` and these decide what each step needs, where Back goes
// and what is sent to the server.
import { knownState } from "./indianStates.js";

export const INDIA = "India";

// The step keys stay the same as before (the host page is sent these names); only their order changed. Shown to the
// patient as Location, Symptoms ("who"), Need, When ("mode"), Review.
export const STEPS = ["location", "who", "need", "mode", "review"];
// Back goes to the previous step; from the first step it returns to Home (like the design).
export const BACK = { location: "home", who: "location", need: "who", mode: "need", review: "mode" };
export const NEXT = { location: "who", who: "need", need: "mode", mode: "review" };

export const SYMPTOMS_MIN = 3;
export const SYMPTOMS_MAX = 1000;
export const VISIT_LABEL = { video: "Virtual visit", "house-call": "House call", "in-clinic": "Clinic visit" };
export const VISIT_TYPES = ["video", "house-call", "in-clinic"];

// ZIP / PIN code: free text for every country, 3 to 10 letters, digits, spaces or hyphens. Same rule as the server.
const ZIP_RE = /^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/;
export const isValidZip = (value) => ZIP_RE.test(String(value || "").trim());
export const ADDRESS_MAX = 300;

// A house call and a clinic visit need the patient's full address and ZIP; a video visit does not.
export const needsAddress = (type) => type === "house-call" || type === "in-clinic";

// The visit type the patient chose on Home (the ?type= of /visit/new); video when missing or unknown.
export const visitTypeFrom = (value) => (VISIT_TYPES.includes(value) ? value : "video");

// Is this type on for the partner? Video always is; house calls and clinic visits only when listed in its services.
export const typeOffered = (type, services) => type === "video" || (Array.isArray(services) && services.includes(type));

// Step 3's heading and the middle part of its subtitle, per type. `city` is where the patient said they are.
export function modeText(type, city = "") {
  if (type === "house-call") return { heading: "Where should the doctor come?", sub: "The doctor visits you at home" };
  if (type === "in-clinic") return { heading: "When would you like to visit?", sub: `Clinic near ${city || "you"}` };
  return { heading: "When would you like to meet?", sub: "Video call with the doctor" };
}

// Nothing is filled in but the visit type chosen on Home: the patient chooses country, state and city themselves (the
// link's state is ignored).
export function emptyDraft(consultationType = "video") {
  return {
    locationCountry: "",
    locationState: "",
    locationCity: "",
    specialty: "",
    reason: "",
    query: "",
    consultationType: visitTypeFrom(consultationType),
    address: "",
    zip: "",
    when: "asap",
    date: "",
    time: "",
    symptoms: "",
    consents: { telehealth: false },
  };
}

// India has a fixed list of 36 states and territories; any other country takes free text.
export const hasStateList = (country) => country === INDIA;

// 1-based position for the progress bar.
export const stepNumber = (step) => STEPS.indexOf(step) + 1;

// Can the patient leave this step? (The Need step moves on by tapping a tile, so it only needs a chosen tile.)
export function canContinue(step, draft) {
  switch (step) {
    case "location":
      return (
        Boolean(draft.locationCountry) &&
        (hasStateList(draft.locationCountry) ? Boolean(knownState(draft.locationState)) : draft.locationState.trim().length > 0) &&
        // Video: the city is optional. House call and clinic visit: city, full address and ZIP are all required.
        (!needsAddress(draft.consultationType) ||
          (draft.locationCity.trim().length > 0 && draft.address.trim().length > 0 && isValidZip(draft.zip)))
      );
    case "need":
      return Boolean(draft.specialty);
    case "mode":
      // As soon as possible, or a picked day and time. The address is asked on the Location step.
      return draft.when === "asap" || (Boolean(draft.date) && Boolean(draft.time));
    case "who":
      return (
        draft.symptoms.trim().length >= SYMPTOMS_MIN &&
        draft.consents.telehealth
      );
    default:
      return true;
  }
}

// The body of POST /api/white-label/appointments.
export function buildBookingBody(draft, { timezone, consentVersion }) {
  const asap = draft.when === "asap";
  return {
    specialty: draft.specialty,
    ...(draft.reason ? { reason: draft.reason } : {}),
    locationCountry: draft.locationCountry,
    locationState: hasStateList(draft.locationCountry) ? draft.locationState : draft.locationState.trim(),
    locationCity: draft.locationCity.trim(),
    problem: draft.symptoms.trim(),
    asap,
    ...(asap ? {} : { date: draft.date, time: draft.time }),
    patientTimezone: timezone,
    consent: { telehealth: true, version: consentVersion },
    consultationType: draft.consultationType,
    ...(needsAddress(draft.consultationType) ? { address: draft.address.trim(), zip: draft.zip.trim() } : {}),
  };
}

// "12 MG Road · ZIP 411001": the address and ZIP on one line.
export const addressWithZip = (draft) => [draft.address.trim(), draft.zip.trim() && `ZIP ${draft.zip.trim()}`].filter(Boolean).join(" · ");

// The Review step's rows: [label, value]. `whenLabel` is the readable date+time.
export function reviewRows(draft, { memberName, partnerName, whenLabel = "" }) {
  const rows = [
    ["Patient", memberName || "You"],
    ["Care", draft.specialty],
    ...(draft.reason && draft.reason !== draft.specialty ? [["Consultation for", draft.reason]] : []),
    ["Visit", VISIT_LABEL[draft.consultationType] || VISIT_LABEL.video],
    ["When", draft.when === "asap" ? "As soon as possible" : whenLabel],
    ["Your location", [draft.locationCity.trim(), draft.locationState.trim(), draft.locationCountry].filter(Boolean).join(", ")],
  ];
  if (needsAddress(draft.consultationType)) rows.push(["Address", addressWithZip(draft)]);
  if (draft.consultationType === "in-clinic") rows.push(["Clinic", `Near ${draft.locationCity.trim()} · our care team confirms it with you`]);
  rows.push(["Your cost", `₹0 · Covered by ${partnerName || "your plan"}`]);
  return rows;
}

// Care tiles: the partner's specialties with a short description and an icon name (see icons.jsx).
const BLURBS = [
  [/pediatr|child|paediatr/i, "Care for children", "kid"],
  [/dermat|skin/i, "Skin, hair, nails", "skin"],
  [/gyn|women|obstet|ob-gyn/i, "Periods, pregnancy, birth control", "fem"],
  [/psych|mental|behavio|counsel/i, "Therapy and psychiatry", "mind"],
  [/cardio|heart/i, "Heart and blood pressure", "bolt"],
  [/general|gp\b|family|primary|physician|internal/i, "Fever, cold, check-ins, ongoing care", "doc"],
  [/second/i, "Review a diagnosis", "file"],
  [/refill|prescription/i, "Ongoing, non-controlled", "pill"],
  [/urgent|emergency/i, "Cold, flu, rash, sprain", "bolt"],
];

// The icon name for a care name (by keywords in it), "doc" when nothing fits.
export const careIcon = (text) => BLURBS.find(([re]) => re.test(text))?.[2] || "doc";

// The partner's own tiles, shown while the search box is empty.
export function careTiles(specialties) {
  return (Array.isArray(specialties) ? specialties : []).map((name) => {
    const hit = BLURBS.find(([re]) => re.test(name));
    return { name, desc: hit ? hit[1] : "See a doctor from home", icon: hit ? hit[2] : "doc" };
  });
}

// Day chips for "Pick a time": today and the next days, as [{ value: "2026-12-12", label: "Today" }...].
export function dayChips(timezone, days = 7, now = new Date()) {
  const fmt = (opts) => new Intl.DateTimeFormat("en-GB", { timeZone: timezone || undefined, ...opts });
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: timezone || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [y, m, d] = iso.split("-").map(Number);
  return Array.from({ length: days }, (_, i) => {
    const at = new Date(Date.UTC(y, m - 1, d + i));
    const value = at.toISOString().slice(0, 10);
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow" : fmt({ timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(at).replace(",", "");
    return { value, label };
  });
}

// "Sat 12 Dec · 10:00 AM" for the Review row and the cards.
export function whenLabel(date, time) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || "");
  if (!m || !time) return "";
  const at = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(at).replace(",", "")} · ${time}`;
}
