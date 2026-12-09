// Every call the white label pages make to /api/white-label, in one place. Requests go through the shared axios
// instance (api.js), which for these URLs uses the white label token held in memory and sends no cookies.
import api from "../api";

const BASE = "/api/white-label";
const AS_WL = { authRole: "whitelabel" };

export const openSession = (token) => api.post(`${BASE}/session`, { token }, { ...AS_WL, skipAuthRefresh: true }).then((r) => r.data);
export const refreshSession = (refreshToken) => api.post(`${BASE}/session/refresh`, { refreshToken }, { ...AS_WL, skipAuthRefresh: true }).then((r) => r.data);
export const endSession = (refreshToken) => api.post(`${BASE}/session/logout`, { refreshToken }, { ...AS_WL, skipAuthRefresh: true }).then((r) => r.data);
export const fetchMe = () => api.get(`${BASE}/me`, AS_WL).then((r) => r.data);
export const fetchPartnerPublic = (slug) => api.get(`${BASE}/partners/${encodeURIComponent(slug)}/public`, { ...AS_WL, skipAuthRefresh: true }).then((r) => r.data);
export const fetchUpcoming = () => api.get(`${BASE}/appointments/upcoming`, AS_WL).then((r) => r.data.items || []);

// Booking (Phase 3). Nothing here touches payment: a covered booking costs the patient ₹0.
export const fetchBookingOptions = () => api.get(`${BASE}/booking/options`, AS_WL).then((r) => r.data);
export const fetchSlots = (date, tz) => api.get(`${BASE}/slots`, { ...AS_WL, params: { date, tz } }).then((r) => r.data);
export const createBooking = (body) => api.post(`${BASE}/appointments`, body, AS_WL).then((r) => r.data);
// { counts: { pending, confirmed, completed }, items }; stage narrows items to one tab.
export const fetchAppointments = (stage) =>
  api.get(`${BASE}/appointments`, { ...AS_WL, ...(stage ? { params: { stage } } : {}) }).then((r) => r.data);

// The bell.
export const fetchNotifications = () => api.get(`${BASE}/notifications`, AS_WL).then((r) => r.data);
export const markNotificationsRead = () => api.post(`${BASE}/notifications/read`, {}, AS_WL).then((r) => r.data);

// Consultation type "Clinic" (Q7): clinics in the patient's city, or another city they type.
export const fetchClinics = (city) => api.get(`${BASE}/clinics`, { ...AS_WL, ...(city ? { params: { city } } : {}) }).then((r) => r.data);

// Records (Phase 4.2): files from the patient's own bookings and calls, and a short-lived link to one of them.
export const fetchUploadedFiles = () => api.get(`${BASE}/documents/uploads`, AS_WL).then((r) => r.data.items || []);
export const fetchUploadedFileUrl = (appointmentId, fileId) =>
  api.get(`${BASE}/documents/uploads/${encodeURIComponent(appointmentId)}/${encodeURIComponent(fileId)}/url`, AS_WL).then((r) => r.data);
