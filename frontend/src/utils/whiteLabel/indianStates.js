// States and union territories for the Location step. The same list is in backend/services/whiteLabel/indianStates.js
// (a backend test checks they match); the server refuses any other value.
export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir",
  "Ladakh", "Lakshadweep", "Puducherry",
];

// The state as written in the list (case-insensitive), or "" when it is not one of them.
export function knownState(value) {
  const wanted = String(value || "").trim().toLowerCase();
  return INDIAN_STATES.find((s) => s.toLowerCase() === wanted) || "";
}
