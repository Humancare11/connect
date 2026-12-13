// Consultation types of a white label booking (Q7): the keys the server stores and the words the pages show.
// Shared by the patient pages (pages/whiteLabel) and the admin booking screens.
export const CONSULTATION_TYPE_LABEL = { video: "Video consultation", "house-call": "House call", "in-clinic": "Clinic visit" };

export const consultationTypeLabel = (type) => CONSULTATION_TYPE_LABEL[type] || CONSULTATION_TYPE_LABEL.video;

// Where a house call or clinic visit happens, as one line; "" for video or when nothing is known.
export function visitLine(type, visit) {
  if (!visit) return "";
  if (type === "house-call") return visit.address || "";
  if (type === "in-clinic") return [visit.clinicName, visit.clinicAddress].filter(Boolean).join(", ");
  return "";
}

// Where the patient said they are, "City, State, Country"; "" when nothing was stored (older bookings).
export function coveredPlace(location) {
  return [location?.city, location?.state, location?.country].filter(Boolean).join(", ");
}
