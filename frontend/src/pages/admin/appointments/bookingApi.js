import api from "../../../api";

// One call per row action. Each answers { msg, booking, paid } on success; on failure the
// error carries the server's { msg, code } (see explainActionError).
const post = (id, action, body = {}) => api.post(`/api/admin/bookings/${id}/${action}`, body);

// specialty: only for a white label (partner-covered) booking, which arrives with none. clinic: only for a covered
// clinic visit, { clinicId } (a listed clinic) or { clinicName, clinicAddress } (typed by hand).
export const assignDoctor = (id, { doctorId, appointmentTime, specialty, clinic }) =>
  post(id, "assign-doctor", { doctorId, ...(appointmentTime ? { appointmentTime } : {}), ...(specialty ? { specialty } : {}), ...(clinic ? { clinic } : {}) });
export const alternateDoctor = (id, { doctorId, clinic }) => post(id, "alternate-doctor", { doctorId, ...(clinic ? { clinic } : {}) });
// Listed clinics for a covered clinic visit: the patient's city, or `city` when given.
export const getBookingClinics = (id, city) => api.get(`/api/admin/bookings/${id}/clinics`, { params: city ? { city } : {} });
export const revertDoctor = (id) => post(id, "revert-doctor");
export const reactivateBooking = (id) => post(id, "reactivate");
export const autoCompleteBooking = (id) => post(id, "auto-complete");
export const cancelBooking = (id, { reason }) => post(id, "cancel", { reason });

// Up to 100 bookings at a time. action: "auto-complete" | "cancel" | "mark-testing" | "unmark-testing" (there is no
// bulk confirm). Answers { summary, results: [{ id, status: ok | not_found | conflict | error, message? }] }.
export const bulk = ({ action, ids, reason }) => api.post("/api/admin/bookings/bulk", { action, ids, ...(reason ? { reason } : {}) });


// Admin reschedule. body: { date: "YYYY-MM-DD", time: "HH:MM", reason, reasonNote?, notify }.
export const rescheduleBooking = (id, body) => post(id, "reschedule", body);
// The booking's state and, with a date, that day's slot grid (available / booked / past / current).
export const getRescheduleSlots = (id, date) =>
  api.get(`/api/admin/bookings/${id}/reschedule-slots`, { params: date ? { date } : {} });
// The original booking and every change, oldest first.
export const getRescheduleHistory = (id) => api.get(`/api/admin/bookings/${id}/reschedule-history`);
// One booking as a list row.
export const getBookingRow = (id) => api.get(`/api/admin/bookings/${id}`);

// The white label companies for the Partner filter: { items: [{ id, name }] }.
export const getBookingPartners = () => api.get("/api/admin/bookings/partners");
