// "appointment-updated" reaches a patient (and a doctor) in their personal room for
// every appointment they have, so a call page must check which one it is about.
// True only when the event names a different appointment: an event without an id is
// treated as this call's own (the "ended while we were offline" path sends none).
export function isForOtherAppointment(payload, appointmentId) {
  const id = payload?.appointmentId;
  if (id === undefined || id === null || id === "") return false;
  return String(id) !== String(appointmentId);
}
