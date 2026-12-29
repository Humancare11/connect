// The new partner dashboard, for both sides. The two sides have the same routes under their own address.
import api from "../api";

const BASE = { partner: "/api/partner/portal", team: "/api/admin/partner-cases/portal" };
const calls = (side) => {
  // Patients' own words must come back as they were typed, so nothing here is rewritten into an upload address.
  const cfg = { authRole: side === "team" ? "admin" : "partner", skipUrlNormalize: true };
  const get = (path, more) => api.get(BASE[side] + path, { ...cfg, ...more }).then((r) => r.data);
  const post = (path, body, more) => api.post(BASE[side] + path, body, { ...cfg, ...more }).then((r) => r.data);
  return {
    config: (timeout) => get("/config", { timeout }),
    search: (body) => post("/cases/search", body),
    open: (id) => get(`/cases/${encodeURIComponent(id)}`),
    create: (form) => post("/cases", form),
    act: (id, action, data) => post(`/cases/${encodeURIComponent(id)}/act`, { action, data }),
    file: (id, file) => get(`/cases/${encodeURIComponent(id)}/files/${encodeURIComponent(file)}`),
    upload: (file) => { const form = new FormData(); form.append("file", file); return post("/files", form); },
    bills: () => get("/bills"),
    billPaid: (id) => post(`/bills/${encodeURIComponent(id)}/paid`),
    // The downloads that both sides already had. A partner's one opens only bills of its own company.
    billUrl: (id) => api.get(`${side === "team" ? "/api/admin/manual-invoices" : "/api/partner/invoices"}/${encodeURIComponent(id)}/download`, cfg).then((r) => r.data),
    // The approved doctors that the Appointments pages use too.
    doctors: () => api.get("/api/doctor/approved", cfg).then((r) => r.data),
    partners: () => get("/partners"),
    // The link and PIN of a video visit. Asked for only when somebody opens or sends them, and never kept.
    pins: (id) => post(`/cases/${encodeURIComponent(id)}/pins`),
    links: (body) => post("/links/search", body),
    live: (ids) => post("/links/live/search", { ids }),
    // The existing Direct Video API makes, extends and closes a room. The PINs in its answer are not used here.
    makeRoom: ({ doctorId, note }) => api.post("/api/direct-video-room", { note, expiresInHours: 72, ...(doctorId ? { doctorId } : {}) }, cfg).then((r) => r.data.room.roomId),
    longerRoom: (room) => api.post(`/api/direct-video-room/${encodeURIComponent(room)}/extend`, { extraHours: 72 }, cfg),
    closeRoom: (room) => api.post(`/api/direct-video-room/${encodeURIComponent(room)}/close`, {}, cfg),
  };
};
export const portalApi = { partner: calls("partner"), team: calls("team") };
