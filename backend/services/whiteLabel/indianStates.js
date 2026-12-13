// The states and union territories a patient can say they are in during the visit (the doctor must be licensed
// there). The same list is in frontend/src/utils/whiteLabel/indianStates.js; tests/whiteLabelBooking.test.js checks
// they match.
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry",
];

// The state as written in the list (case-insensitive match), or "" when it is not a known state.
function knownState(value) {
  const wanted = String(value || "").trim().toLowerCase();
  return INDIAN_STATES.find((s) => s.toLowerCase() === wanted) || "";
}

module.exports = { INDIAN_STATES, knownState };
