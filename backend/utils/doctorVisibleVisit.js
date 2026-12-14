// What a doctor may see of a white label booking's `visit`: the patient's address and ZIP only for a HOUSE CALL (the doctor
// goes there). For a clinic visit (or anything else) they are removed from what the doctor's endpoints return; the clinic
// the care team picked stays. Returns the appointment itself when nothing needs removing, else a copy.
function forDoctor(appointment) {
  if (!appointment || !appointment.visit || typeof appointment.visit !== "object") return appointment;
  if (appointment.consultationType === "house-call") return appointment;
  if (!("patientAddress" in appointment.visit) && !("zip" in appointment.visit)) return appointment;
  const { patientAddress: _a, zip: _z, ...visit } = appointment.visit;
  return { ...appointment, visit };
}

module.exports = { forDoctor };
