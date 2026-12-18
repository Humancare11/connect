// The two admin case lists. Both are PartnerCases.jsx over GET /api/admin/partner-cases; `source` is what they ask the
// API for. No React: the menu (adminNav.js) and the assign page logic import this file too.

// The white label page's name: menu, page title, Back links and dashboard card all read it. Rename it here.
export const WHITE_LABEL_CASES_NAME = "White Label Cases";

export const STANDARD_CASES_PATH = "/admin-dashboard/partner-cases";
export const WHITE_LABEL_CASES_PATH = "/admin-dashboard/white-label-cases";

export const CASE_LISTS = {
  standard: {
    source: "standard",
    name: "Partner Cases",
    path: STANDARD_CASES_PATH,
    subtitle: "Care cases submitted by Partner Companies",
    empty: "No partner cases found.",
    error: "Failed to load partner cases.",
    // Columns and cells. Partner Cases keeps the table exactly as it was: Urgency and Amount stay, and there is no button
    // column (only a white label row has a booking to open).
    layout: "standard",
    columns: 9, // the loading, error and empty rows span them all
    showUrgency: true,
    showAmount: true,
    showDetailsButton: false,
  },
  "white-label": {
    source: "white-label",
    name: WHITE_LABEL_CASES_NAME,
    path: WHITE_LABEL_CASES_PATH,
    subtitle: "Video consultations, house calls and clinic visits booked through white label partners",
    empty: "No white label cases found.",
    error: "Failed to load white label cases.",
    // White Label Cases: a separate Appointment column, the patient's email, doctor links and one "View details" button;
    // no Urgency (the booking never asks for it) and no Amount (always covered by the partner).
    layout: "white-label",
    columns: 9,
    showUrgency: false,
    showAmount: false,
    showDetailsButton: true,
  },
};

// The list a case belongs to.
export const caseListOf = (c) => CASE_LISTS[c?.source === "white-label" ? "white-label" : "standard"];
