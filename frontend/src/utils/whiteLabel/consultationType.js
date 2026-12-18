// Consultation types of a white label booking (Q7): the keys the server stores and the words the pages show.
// Shared by the patient pages (pages/whiteLabel) and the admin booking screens.
export const CONSULTATION_TYPE_LABEL = { video: "Video consultation", "house-call": "House call", "in-clinic": "Clinic visit" };

export const consultationTypeLabel = (type) => CONSULTATION_TYPE_LABEL[type] || CONSULTATION_TYPE_LABEL.video;

// Where a house call or clinic visit happens, as one line; "" for video or when nothing is known.
export function visitLine(type, visit) {
  if (!visit) return "";
  // The address and ZIP on one line (a house call booked before the ZIP existed has just its address).
  if (type === "house-call") return [visit.patientAddress || visit.address, visit.zip && `ZIP ${visit.zip}`].filter(Boolean).join(" · ");
  if (type === "in-clinic") return [visit.clinicName, visit.clinicAddress].filter(Boolean).join(", ");
  return "";
}

// Where the patient said they are, "City, State, Country"; "" when nothing was stored (older bookings).
export function coveredPlace(location) {
  return [location?.city, location?.state, location?.country].filter(Boolean).join(", ");
}

// The patient's own address and ZIP / PIN code for a house call or clinic visit: { address, zip }, "" for what is missing.
// A house call booked before the ZIP existed keeps its address in `visit.address`; a clinic visit booked then has none.
export function patientPlace(type, visit) {
  if (type !== "house-call" && type !== "in-clinic") return { address: "", zip: "" };
  return { address: (visit?.patientAddress || (type === "house-call" ? visit?.address : "") || "").trim(), zip: (visit?.zip || "").trim() };
}

// The same on one line for admin screens: "12 MG Road, Pune · ZIP 411001". "Not provided" for a house call or clinic
// visit with nothing stored (older bookings); "" for video.
export function patientPlaceText(type, visit) {
  if (type !== "house-call" && type !== "in-clinic") return "";
  const { address, zip } = patientPlace(type, visit);
  return [address, zip && `ZIP ${zip}`].filter(Boolean).join(" · ") || "Not provided";
}
