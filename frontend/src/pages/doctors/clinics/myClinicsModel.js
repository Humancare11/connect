// Pure helpers for the doctor's "My Clinics" screens (list, view, edit). Unit tested.
// The doctor sees the admin's status as a chip and a one-line explanation, never the admin note or any admin-only field:
// every value shown here is picked by name from the listing, so nothing else can reach a screen.
import { countryOf, phoneOf, placeLine, servicesOf, websiteHref, websiteLabel } from "../../admin/clinicListingsView.js";
import { serviceProblem } from "../enrollment/clinicRules.js";

export { placeLine, countryOf, phoneOf, servicesOf, websiteHref, websiteLabel };

const text = (value) => (value === undefined || value === null ? "" : String(value).trim());

// Admin status (new / contacted / approved / closed) as the doctor reads it.
export const STATUS = {
  new: {
    label: "Submitted", chip: "blue",
    line: "We have received your listing. Our team will review it.",
    view: ["We have received your listing. Our team will review it.", "You can still change your details."],
    edit: "This listing is Submitted. Saving updates it for our team.",
  },
  contacted: {
    label: "Contacted", chip: "amber",
    line: "Our team has been in touch about this listing.",
    view: ["Our team has been in touch about this listing.", "You can still update your details. Our team will see the change."],
    edit: "Our team has been in touch about this listing. Saving updates it, and our team will see the change.",
  },
  approved: {
    label: "Approved", chip: "green",
    line: "Our team has approved this listing.",
    view: ["Our team has approved this listing.", "You can still update your details. Our team will see the change."],
    edit: "This listing is Approved. Saving updates it, and our team will see the change.",
  },
  closed: {
    label: "Closed", chip: "green",
    line: "Closed by our team. If you edit it, it goes back to our team as Submitted.",
    view: ["This listing is closed.", "If you edit it, it goes back to our team as Submitted."],
    edit: "This listing is Closed. If you save changes, it goes back to our team as Submitted.",
  },
};
export const statusOf = (listing) => STATUS[listing?.status] || STATUS.new;

// "02 Dec 2026"; empty for a missing or broken date.
export function formatDay(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
export const submittedOn = (listing) => formatDay(listing?.createdAt);
// The doctor's own last change, else the day it was submitted. Never updatedAt or statusUpdatedAt: those also move when
// the admin saves a note.
export const updatedOn = (listing) => formatDay(listing?.doctorUpdatedAt || listing?.createdAt);

// "Specialty clinic · Mumbai, India"
export const typeAndPlace = (listing) => [text(listing?.clinicType), placeLine(listing)].filter(Boolean).join(" · ");

// The services as chips: the list, or the old text split on commas, semicolons and lines.
export const servicesList = (listing) => servicesOf(listing);
// The first reason a service chip is not acceptable ("" when all pass); old data may have digits or symbols.
export const firstServiceProblem = (list) => (list || []).map(serviceProblem).find(Boolean) || "";

// Which of the four view sections are complete (the 4th is optional: complete when it has text).
export function sectionsDone(listing) {
  const l = listing || {};
  const has = (v) => Boolean(text(v));
  return [
    has(l.clinicName) && has(l.clinicType) && servicesList(l).length > 0,
    has(l.contactPerson) && has(l.email) && has(phoneOf(l)),
    has(countryOf(l)) && has(l.city) && has(l.street || l.address),
    has(l.additionalInfo),
  ];
}
export const SECTIONS = [
  ["Clinic information", "Name, type and services"],
  ["Contact", "Who our team should reach"],
  ["Location", "Where the clinic is"],
  ["Additional information", "Anything else our team should know"],
];

// The street line: the structured street, or the one-line address of older listings.
export const streetOf = (listing) => text(listing?.street) || text(listing?.address);

// The text of a failed save: server message, or a safe default.
export function saveErrorText(err, fallback = "Could not save the listing. Please try again.") {
  const data = err?.response?.data || {};
  return text(data.message || data.msg) || fallback;
}
