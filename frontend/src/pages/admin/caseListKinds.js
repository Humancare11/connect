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
    // Only a white label row has an Assign / Open button, so this list has no action column.
    hasActions: false,
  },
  "white-label": {
    source: "white-label",
    name: WHITE_LABEL_CASES_NAME,
    path: WHITE_LABEL_CASES_PATH,
    subtitle: "Video consultations, house calls and clinic visits booked through white label partners",
    empty: "No white label cases found.",
    error: "Failed to load white label cases.",
    hasActions: true,
  },
};

// The list a case belongs to.
export const caseListOf = (c) => CASE_LISTS[c?.source === "white-label" ? "white-label" : "standard"];
