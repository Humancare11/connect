// Golden recording of an appointment call's Socket.IO traffic (tests/appointment-golden-recording.spec.js).
//
// The backend writes every event it receives or sends to a JSON-lines file (helpers/socket-recorder-preload.cjs).
// This module turns one run of that file into a stable description of the call, per scenario step and per role:
//   - which messages go each way (event name + the SHAPE of the payload: keys, types, fixed values),
//   - in which order they first appear,
//   - how many milliseconds a few timer-driven gaps take.
// A later run is compared with the stored golden file. New events, missing events, a changed payload shape, a new
// order or a timer far from today's value all fail with a message that names the step, the role and the message.
import fs from "node:fs";

// Sent many times, at a rate that depends on the machine: their shape is checked once for the whole call, but they
// are left out of each step's list and order.
export const NOISY_EVENTS = new Set(["ice-candidate", "call-stats", "video-telemetry", "hc-ping", "active-users-count", "call-live-stats"]);
// Camera/mic health reports for the admin call report: sent when a track changes, which races with closing a tab.
const NOISY_CALL_EVENT_TYPES = new Set(["media_health"]);
export const isNoisy = (rec) =>
  NOISY_EVENTS.has(rec.event) || (rec.event === "call-event" && NOISY_CALL_EVENT_TYPES.has(rec.args?.[0]?.type));

// Values that differ on every run: only their type is kept.
const VARIABLE_KEYS = new Set([
  "appointmentId", "userId", "senderId", "offerId", "roomId", "guestId", "socketId", "sessionId", "id", "_id",
  "sdp", "candidate", "sdpMid", "sdpMLineIndex", "usernameFragment", "createdAt", "timestamp", "t", "at", "text",
  "fileUrl", "senderName", "name", "clientInfo", "userAgent", "details", "capabilities",
]);

export function shape(value, key = "") {
  if (value === null) return null;
  if (value === undefined) return "<undefined>";
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return "<num>";
  if (typeof value === "string") {
    if (value === "<redacted>") return "<redacted>";
    if (VARIABLE_KEYS.has(key)) return "<str>";
    return value.length > 80 ? "<long-str>" : value;
  }
  if (Array.isArray(value)) return value.length ? [shape(value[0], key)] : [];
  if (typeof value === "object") {
    // Stats and checks carry numbers and optional fields that depend on the moment: keep the key names only.
    if (["stats", "checks", "media", "sample", "details", "capabilities", "clientInfo"].includes(key)) {
      return Object.keys(value).sort();
    }
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = shape(value[k], k);
    return out;
  }
  return `<${typeof value}>`;
}

const direction = (key) => key.slice(0, key.indexOf(" "));
const orderIn = (keys, dir) => keys.filter((k) => direction(k) === dir);
const withoutDirection = (key) => key.slice(key.indexOf(" ") + 1);

export const messageKey = (rec) => `${rec.dir} ${rec.event} ${JSON.stringify(shape(rec.args))}`;

export function readRecords(file) {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

// Which socket belongs to which role in THIS call: every socket that asked to join this appointment room.
export function socketRoles(records, appointmentId) {
  const roles = new Map();
  for (const r of records) {
    if (r.dir === "in" && r.event === "join-appointment-room" && r.args?.[0]?.appointmentId === appointmentId) {
      roles.set(r.sid, r.args[0].role === "doctor" ? "doctor" : "patient");
    }
  }
  return roles;
}

// steps: [{ name, at }] in order; a record belongs to the last step that started at or before it.
export function describeRun(records, appointmentId, steps, { endAt = Infinity } = {}) {
  const roles = socketRoles(records, appointmentId);
  const mine = records.filter((r) => roles.has(r.sid) && r.at <= endAt);
  const stepOf = (at) => {
    let name = null;
    for (const s of steps) if (at >= s.at) name = s.name;
    return name;
  };
  const description = { steps: {}, noisy: {} };
  for (const s of steps) description.steps[s.name] = { doctor: [], patient: [] };
  for (const r of mine) {
    const role = roles.get(r.sid);
    const key = messageKey(r);
    if (isNoisy(r)) {
      description.noisy[role] ||= [];
      if (!description.noisy[role].includes(key)) description.noisy[role].push(key);
      continue;
    }
    const step = stepOf(r.at);
    if (!step) continue;
    const list = description.steps[step][role];
    if (!list.includes(key)) list.push(key);
  }
  return { description, records: mine, roles };
}

// Longest common subsequence: the order two runs agree on.
function lcs(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      out.push(a[i]);
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i += 1;
    else j += 1;
  }
  return out;
}

// A golden file from one run, or an existing golden widened by another run of the same code: messages seen in
// only one of the runs become optional, the order keeps only what both runs agree on, and each timer keeps the
// range of values seen.
export function toGolden(description, timers, previous = null) {
  const golden = { version: 1, runs: 1, steps: {}, noisy: description.noisy, timers: {} };
  for (const [step, byRole] of Object.entries(description.steps)) {
    golden.steps[step] = {};
    for (const [role, list] of Object.entries(byRole)) {
      golden.steps[step][role] = { required: [...list], optional: [], order: [...list] };
    }
  }
  for (const [name, ms] of Object.entries(timers)) golden.timers[name] = { min: ms, max: ms };
  if (!previous) return golden;

  golden.runs = (previous.runs || 1) + 1;
  for (const [step, byRole] of Object.entries(golden.steps)) {
    for (const [role, entry] of Object.entries(byRole)) {
      const prev = previous.steps?.[step]?.[role];
      if (!prev) continue;
      const prevAll = new Set([...prev.required, ...prev.optional]);
      const now = new Set(entry.required);
      const required = prev.required.filter((k) => now.has(k));
      const optional = [...new Set([...prev.optional, ...prev.required, ...entry.required])].filter((k) => !required.includes(k));
      for (const k of entry.required) if (!prevAll.has(k) && !optional.includes(k)) optional.push(k);
      // Per direction (see compareWithGolden): the order both runs agree on, for "in" and for "out".
      const keep = (list, dir) => list.filter((k) => required.includes(k) && direction(k) === dir);
      const order = ["in", "out"].flatMap((dir) => lcs(keep(prev.order, dir), keep(entry.order, dir)));
      byRole[role] = { required, optional, order };
    }
  }
  for (const role of new Set([...Object.keys(previous.noisy || {}), ...Object.keys(golden.noisy)])) {
    golden.noisy[role] = [...new Set([...(previous.noisy?.[role] || []), ...(golden.noisy[role] || [])])];
  }
  for (const [name, prev] of Object.entries(previous.timers || {})) {
    const cur = golden.timers[name];
    golden.timers[name] = cur ? { min: Math.min(prev.min, cur.min), max: Math.max(prev.max, cur.max) } : prev;
  }
  return golden;
}

// Timer tolerance: the recorded range, widened by 20% of its upper value, and by at least 1.5 s each way. These are
// timers (grace periods, delays, sample intervals), so a changed timer shows up outside this band (the 30 s
// leave grace is accepted from 24 to 36 s).
export function timerWindow({ min, max }) {
  const slack = Math.max(1500, max * 0.2);
  return { low: Math.max(0, min - slack), high: max + slack };
}

// Order is compared per direction: what one socket sends is in its own order, and what the server sends it is in
// the server's order. Across the two, the order depends on two browsers racing, so it is not compared.

export function compareWithGolden(golden, description, timers) {
  const problems = [];
  // A message today's code sends only sometimes, in some recovery step (a short "camera blocked" while one side
  // rebuilds its connection, from either side), is accepted in any step, either way round. It is still a failure if
  // its shape changes or it is a new event.
  const sometimes = new Set();
  for (const byRole of Object.values(golden.steps)) {
    for (const entry of Object.values(byRole)) entry.optional.forEach((k) => sometimes.add(withoutDirection(k)));
  }
  for (const [step, byRole] of Object.entries(golden.steps)) {
    for (const [role, entry] of Object.entries(byRole)) {
      const seen = description.steps[step]?.[role] || [];
      const allowed = new Set([...entry.required, ...entry.optional]);
      for (const k of entry.required) if (!seen.includes(k)) problems.push(`${step} / ${role}: missing  ${k}`);
      for (const k of seen) if (!allowed.has(k) && !sometimes.has(withoutDirection(k))) problems.push(`${step} / ${role}: new      ${k}`);
      for (const dir of ["in", "out"]) {
        const want = orderIn(entry.order, dir);
        const got = orderIn(seen, dir).filter((k) => want.includes(k));
        if (got.length === want.length && JSON.stringify(got) !== JSON.stringify(want)) {
          problems.push(`${step} / ${role}: order of "${dir}" messages changed\n    golden:   ${want.join("\n              ")}\n    observed: ${got.join("\n              ")}`);
        }
      }
    }
  }
  for (const [role, keys] of Object.entries(description.noisy)) {
    const allowed = new Set(golden.noisy?.[role] || []);
    for (const k of keys) if (!allowed.has(k)) problems.push(`repeated events / ${role}: new  ${k}`);
  }
  for (const [name, range] of Object.entries(golden.timers)) {
    const ms = timers[name];
    if (ms === undefined) {
      problems.push(`timer "${name}": not measured in this run (golden ${range.min}-${range.max} ms)`);
      continue;
    }
    const { low, high } = timerWindow(range);
    if (ms < low || ms > high) problems.push(`timer "${name}": ${ms} ms, golden ${range.min}-${range.max} ms (allowed ${Math.round(low)}-${Math.round(high)})`);
  }
  return problems;
}

// ── Timers read from the recording ───────────────────────────────────────────
export const firstAfter = (records, at, pred) => records.find((r) => r.at >= at && pred(r));

export function median(values) {
  if (!values.length) return undefined;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

// Median gap between consecutive matching records (e.g. the call-stats sample interval).
export function medianGap(records, pred) {
  const times = records.filter(pred).map((r) => r.at);
  const gaps = [];
  for (let i = 1; i < times.length; i += 1) gaps.push(times[i] - times[i - 1]);
  return median(gaps);
}
