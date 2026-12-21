// The live translation per-call report (TRANSCRIPT_HEALTH_LOG on): counts per appointment and per role of what the server did with the
// translation traffic, logged as one "[tr-call-report]" line every 5 minutes while the appointment room is active and once when it empties.
//
//   captions / status / lang / langReq / consent   events relayed to the other person, by kind
//   rej.<event>.<code>                             events refused (not_in_room, rate_limited, invalid_payload, ...), by event and code
//   joins / leaves                                 the role's sockets entering and leaving the appointment room
//   tokens / tok429cap / tok429rate                speech tokens issued, refused by the per-appointment cap or by the rate limiter
// Counts and fixed codes only: never a caption, a name, a token or a socket id. Nothing is stored; the counts of a call are dropped with
// its final line. Off (counts nothing, logs nothing) unless the switch is on.
const RELAYED = { caption: "captions", "tr-status": "status", "lang-changed": "lang", "lang-request": "langReq", "tr-consent": "consent", "caption-ack": "acks" };
const CODE = /^[a-z_-]{1,40}$/;
const APPT = /^[0-9a-f]{24}$/i;
const INTERVAL_MS = 5 * 60 * 1000;

const roleKey = (role) => (role === "doctor" ? "doctor" : role === "user" || role === "patient" ? "patient" : "other");

function createCallReport({
  isEnabled = () => false,
  log = (line) => console.log(line),
  serverBuild = () => "unknown",
  now = () => Date.now(),
  intervalMs = INTERVAL_MS,
  setIntervalFn = (fn, ms) => setInterval(fn, ms),
  clearIntervalFn = (id) => clearInterval(id),
} = {}) {
  const calls = new Map(); // appointmentId -> { startedAt, roles: { doctor: {}, patient: {}, other: {} } }
  let timer = null;

  function bump(appointmentId, role, key, n = 1) {
    if (!isEnabled()) return;
    const id = String(appointmentId || "");
    if (!APPT.test(id)) return;
    let call = calls.get(id);
    if (!call) { call = { startedAt: now(), roles: { doctor: {}, patient: {}, other: {} } }; calls.set(id, call); }
    const counts = call.roles[roleKey(role)];
    counts[key] = (counts[key] || 0) + n;
  }

  function line(id, phase) {
    const call = calls.get(id);
    const parts = [`[tr-call-report] appt=${id} phase=${phase} srv=${serverBuild()} ageSec=${call ? Math.round((now() - call.startedAt) / 1000) : 0}`];
    if (call) {
      for (const role of ["doctor", "patient", "other"]) {
        const counts = call.roles[role];
        for (const key of Object.keys(counts).sort()) parts.push(`${role}.${key}=${counts[key]}`);
      }
    }
    return parts.join(" ");
  }

  const api = {
    relayed(appointmentId, role, event) { if (RELAYED[event]) bump(appointmentId, role, RELAYED[event]); },
    rejected(appointmentId, role, event, code) {
      const e = CODE.test(String(event)) ? String(event) : "other";
      const c = CODE.test(String(code)) ? String(code) : "other";
      bump(appointmentId, role, `rej.${e}.${c}`);
    },
    joined(appointmentId, role) { bump(appointmentId, role, "joins"); },
    left(appointmentId, role) { bump(appointmentId, role, "leaves"); },
    tokenIssued(appointmentId, role) { bump(appointmentId, role, "tokens"); },
    tokenRefused(appointmentId, role, code) { bump(appointmentId, role, code === "appointment_cap" ? "tok429cap" : code === "hourly_budget" ? "tok429budget" : "tok429rate"); },
    // The appointment room is empty: one final line, then this call's counts are dropped.
    roomEmpty(appointmentId) {
      const id = String(appointmentId || "");
      if (!calls.has(id)) return;
      if (isEnabled()) { try { log(line(id, "final")); } catch { /* logging only */ } }
      calls.delete(id);
    },
    // Every interval: one line for each appointment that has counts.
    tick() {
      if (!isEnabled()) { calls.clear(); return; }
      for (const id of calls.keys()) { try { log(line(id, "periodic")); } catch { /* logging only */ } }
    },
    start() {
      if (timer !== null) return;
      timer = setIntervalFn(() => api.tick(), intervalMs);
      if (timer && typeof timer.unref === "function") timer.unref();
    },
    stop() { if (timer !== null) clearIntervalFn(timer); timer = null; },
    size: () => calls.size,
    lineFor: (appointmentId, phase = "periodic") => line(String(appointmentId), phase),
  };
  return api;
}

// The one the server uses.
const { isTranscriptionEnabled, isHealthLogEnabled } = require("./config");
const { getBuildSha } = require("../buildSha");
const callReport = createCallReport({ isEnabled: () => isTranscriptionEnabled() && isHealthLogEnabled(), serverBuild: () => getBuildSha() });

module.exports = { createCallReport, callReport, INTERVAL_MS, roleKey };
