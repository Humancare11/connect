// Backend calls for consultation recording (backend/routes/consultationRecordings.js).
import api from "../../api";

const BASE = "/api/consultation-recordings";

// Where a call's recording goes, and how the doctor side proves who it is:
//   appointment calls: the doctor's login (authRole "doctor");
//   PIN direct calls: the doctor seat's session token in X-Direct-Session.
function target({ kind, refId, getSessionToken }) {
  const id = encodeURIComponent(String(refId || ""));
  if (kind === "direct") {
    return {
      base: `${BASE}/direct/${id}`,
      config: () => ({ skipAuthRefresh: true, headers: { "X-Direct-Session": getSessionToken?.() || "" } }),
    };
  }
  return {
    base: `${BASE}/doctor/appointment/${id}`,
    config: () => ({ authRole: "doctor", headers: {} }),
  };
}

export function createRecordingApi(options) {
  const { base, config } = target(options);
  return {
    async start(mimeType) {
      const res = await api.post(`${base}/segments`, { mimeType }, config());
      return res.data || {};
    },
    async upload(segmentNo, seq, blob) {
      const cfg = config();
      await api.post(`${base}/segments/${segmentNo}/chunks/${seq}`, blob, {
        ...cfg,
        headers: { ...cfg.headers, "Content-Type": "application/octet-stream" },
        skipUrlNormalize: true,
      });
    },
    async finish(segmentNo) {
      await api.post(`${base}/segments/${segmentNo}/finish`, {}, config());
    },
  };
}

export async function fetchRecordingSettings() {
  try {
    const res = await api.get(`${BASE}/settings`, { skipAuthRefresh: true });
    return { enabled: Boolean(res.data?.enabled), notice: Boolean(res.data?.notice) };
  } catch {
    return { enabled: false, notice: false };
  }
}

// Admin side.
export async function fetchCallRecording(kind, refId) {
  const res = await api.get(`${BASE}/admin/${kind}/${encodeURIComponent(refId)}`, { authRole: "admin" });
  return res.data;
}

export async function fetchRecordingLink(kind, refId, segmentNo, { download = false } = {}) {
  const res = await api.get(
    `${BASE}/admin/${kind}/${encodeURIComponent(refId)}/segments/${segmentNo}/link${download ? "?download=1" : ""}`,
    { authRole: "admin" },
  );
  return res.data;
}
