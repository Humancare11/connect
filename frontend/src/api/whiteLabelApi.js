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
