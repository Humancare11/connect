// What a doctor may see of a white label booking's `visit`: the patient's address and ZIP only for a HOUSE CALL (the doctor
// goes there). For a clinic visit (or anything else) they are removed; the clinic the care team picked stays.
//
// Applied in ONE place: middleware/verifyToken.js calls guardDoctorResponse() for every request authenticated as a doctor,
// so each JSON response a doctor gets is cleaned on the way out and a new doctor endpoint cannot forget it. Handlers must
// not call this themselves. Patients and admins are not touched.
function forDoctor(appointment) {
  if (!appointment || !appointment.visit || typeof appointment.visit !== "object") return appointment;
  if (appointment.consultationType === "house-call") return appointment;
  if (!("patientAddress" in appointment.visit) && !("zip" in appointment.visit)) return appointment;
  const { patientAddress: _a, zip: _z, ...visit } = appointment.visit;
  return { ...appointment, visit };
}

// Wraps res.json: forDoctor() on every object in the body, at any depth. The replacer runs after toJSON(), so mongoose
// documents and lean objects are handled alike, and nothing that was passed in is changed.
function guardDoctorResponse(req, res) {
  if (req.user?.role !== "doctor") return;
  const json = res.json.bind(res);
  res.json = (body) => {
    if (body === null || typeof body !== "object") return json(body);
    return json(JSON.parse(JSON.stringify(body, (_key, value) => forDoctor(value))));
  };
}

module.exports = { forDoctor, guardDoctorResponse };
