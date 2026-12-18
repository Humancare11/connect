// The desktop layout of the white label page (docs/design "desktop view"), as plain functions so they can be tested
// with `node --test` (desktopLayout.test.mjs). The desktop layout is used only in a browser window at least 900px wide
// and never inside a partner's app WebView, so a phone and an app always get the phone screen.
import { VISIT_LABEL, addressWithZip, needsAddress } from "./visitFlow.js";
import { visitPhase } from "./visitStatus.js";

export const DESKTOP_MIN_WIDTH = 900;
export const DESKTOP_QUERY = `(min-width: ${DESKTOP_MIN_WIDTH}px)`;

// App WebViews (see hostBridge.detectHost). A website iframe is not one: a wide iframe gets the desktop layout.
const APP_HOSTS = ["react-native", "flutter", "ios"];

// Desktop layout? `wide` is whether DESKTOP_QUERY matches; `host` is detectHost().
export const isDesktopLayout = (wide, host) => Boolean(wide) && !APP_HOSTS.includes(host);

// The top menu's sections, in order: [key, label, path under the page's base].
export const DESK_NAV = [
  ["home", "Home", ""],
  ["visits", "Visits", "visits"],
  ["records", "Records", "records"],
  ["notes", "Notes", "visit-notes"],
];

// Which menu item is lit for a path under the base. Booking, a visit and Visit complete belong to Home (as in the design).
export function navSection(pathname, base) {
  const first = String(pathname || "").slice(String(base || "").length).replace(/^\/+|\/+$/g, "").split("/")[0];
  if (first === "visits") return "visits";
  if (first === "records") return "records";
  if (first === "visit-notes") return "notes";
  return "home";
}

// The step bar's labels for the five booking steps (visitFlow.STEPS).
export const DESK_STEP_LABEL = { location: "Location", who: "Symptoms", need: "Need", mode: "When", review: "Review" };

// "Pediatrics", or "Fever · General Physician" when a search result chose a condition of a specialty.
export const careText = (draft) =>
  draft.reason && draft.reason !== draft.specialty ? `${draft.reason} · ${draft.specialty}` : draft.specialty || "";

// The live summary beside the booking form: [label, value]; an empty value shows "Not yet".
export function summaryRows(draft, { memberName, partnerName, whenLabel = "" }) {
  const rows = [
    ["Patient", memberName || "You"],
    ["Location", [draft.locationCity.trim(), draft.locationState.trim(), draft.locationCountry].filter(Boolean).join(", ")],
    ["Care", careText(draft)],
    ["When", draft.when === "asap" ? "As soon as possible" : whenLabel],
  ];
  if (needsAddress(draft.consultationType)) rows.push(["Address", addressWithZip(draft)]);
  rows.push(["Your cost", `₹0 · Covered by ${partnerName || "your plan"}`]);
  return rows;
}

// The status pill of a visit in the tables: [text, tone]. Tones: "c" confirmed, "d" completed, "p" still pending.
export function statusPill(card) {
  const phase = visitPhase(card);
  if (phase === "done") return ["Completed", "d"];
  if (phase === "confirmed") return ["Confirmed", "c"];
  if (phase === "assigned") return ["Waiting for doctor", "p"];
  return ["Matching a doctor", "p"];
}

// The action button of a visit row: { label, to } with `to` relative to the base ("call/<id>" carries the call's state).
export function visitAction(card) {
  const phase = visitPhase(card);
  const type = card?.consultationType || "video";
  if (phase === "done") return { label: "Documents", to: `complete/${card.id}`, call: false };
  if (phase === "confirmed" && type === "video") return { label: "Join", to: `call/${card.id}`, call: true };
  return { label: "View", to: `visit/${card.id}`, call: false };
}

const CARE_MAX = 48;

// The "Care" cell of a visit row: what the patient wrote (cut to one short line), else the condition, else the specialty.
export function visitCare(card) {
  const text = String(card?.problem || "").replace(/\s+/g, " ").trim();
  if (text) return text.length > CARE_MAX ? `${text.slice(0, CARE_MAX - 1).trimEnd()}…` : text;
  return card?.reason || card?.specialty || VISIT_LABEL.video;
}

// The visit type's words for the "Type" column.
export const visitTypeText = (card) => VISIT_LABEL[card?.consultationType] || VISIT_LABEL.video;
