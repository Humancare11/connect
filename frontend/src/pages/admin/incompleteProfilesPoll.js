// Live refresh of the admin Incomplete Profiles list: a silent poll every 2 seconds.
//
// Plain fetch, NOT the shared api client (../../api.js): that client's request interceptor
// fires the session-activity event on every request, and a background poll must never count
// as the admin being active. This module therefore imports neither api.js nor utils/session.js;
// the page hands in the admin's access token getter. A failed poll (401, network) is simply
// skipped: the next user-driven request goes through the api client, which refreshes the session.
//
// A poll is skipped while: the tab is hidden, a delete confirmation or the View dialog is
// open, any row is selected, a delete is running, or a list request is already in flight.

export const POLL_INTERVAL_MS = 2000;
export const LIST_PATH = "/api/admin/incomplete-profiles";

// Replaced by Vite at build time; undefined under Node (tests), where the base is "".
const API_BASE = (import.meta.env && import.meta.env.VITE_API_URL) || "";

export function canPoll({ hidden, confirmOpen, viewOpen, selectedCount, busy, inFlight } = {}) {
  return !hidden && !confirmOpen && !viewOpen && !(selectedCount > 0) && !busy && !inFlight;
}

// The same silent GET for any admin path (the open doctor profile uses it).
export async function fetchJsonSilently(path, { fetchImpl = globalThis.fetch, getToken = () => "", base = API_BASE } = {}) {
  try {
    if (typeof fetchImpl !== "function") return null;
    const headers = { Accept: "application/json", "X-Auth-Role": "admin" };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchImpl(`${String(base || "").replace(/\/+$/, "")}${path}`, { method: "GET", headers, credentials: "include" });
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function listUrl(params = {}, base = API_BASE) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const qs = query.toString();
  return `${String(base || "").replace(/\/+$/, "")}${LIST_PATH}${qs ? `?${qs}` : ""}`;
}

// One silent list request. Returns the parsed body, or null on any failure.
export async function fetchListSilently(params, { fetchImpl = globalThis.fetch, getToken = () => "", base } = {}) {
  try {
    if (typeof fetchImpl !== "function") return null;
    const headers = { Accept: "application/json", "X-Auth-Role": "admin" };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchImpl(listUrl(params, base), { method: "GET", headers, credentials: "include" });
    if (!res || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Calls tick() every intervalMs while canPoll() allows it. pokeNow() runs one check straight
// away (e.g. when the tab becomes visible again).
export function createPoller({
  intervalMs = POLL_INTERVAL_MS,
  canPoll: allowed = () => true,
  tick,
  setIntervalImpl = (fn, ms) => setInterval(fn, ms),
  clearIntervalImpl = (id) => clearInterval(id),
} = {}) {
  let handle = null;
  const check = () => {
    if (allowed()) tick();
  };
  return {
    start() {
      if (handle === null) handle = setIntervalImpl(check, intervalMs);
    },
    stop() {
      if (handle !== null) clearIntervalImpl(handle);
      handle = null;
    },
    pokeNow: check,
    isRunning: () => handle !== null,
  };
}
