// Phase 4: admin alerts for call problems: direct rooms (email + in-app) and
// appointment calls (email only). Hooked into server.js's
// logDirectRoom() as a fire-and-forget side effect — see onEvent() below,
// which must never throw or block the socket handler that produced the
// event. All state here is in-memory only (same trust model as
// directRoomRoles/directRoomSockets elsewhere in server.js): a restart loses
// debounce/retry/connected bookkeeping, which is acceptable for a
// best-effort admin notification, not a source of truth.
const DEBOUNCE_MS = 10 * 60 * 1000; // max one alert per room per 10 minutes
const RETRY_WINDOW_MS = 5 * 60 * 1000;
const RETRY_THRESHOLD = 3; // taps on the Retry button
const AUTO_RETRY_THRESHOLD = 6; // reconnect requests the client sends by itself
const NEVER_CONNECTED_MS = 60 * 1000;
const CANT_JOIN_MS = 30 * 1000;
const REFUSED_WINDOW_MS = 5 * 60 * 1000;
const SIGNAL_ERROR_WINDOW_MS = 2 * 60 * 1000;
const PROBLEM_THRESHOLD = 3; // refused joins, or not_in_room errors
const MAX_EMAILS_PER_HOUR = 20; // all rooms together
const HOUR_MS = 60 * 60 * 1000;

// Refusals that mean someone who should be in the call is not getting in. The
// others (expired link, call already over, PIN not entered yet, a second tab)
// are ordinary.
const ACTIONABLE_REFUSALS = {
  direct: new Set(["server_error", "full", "full_toctou"]),
  appointment: new Set(["server_error", "room_full", "unauthenticated"]),
};

// Emails carry the first 8 characters of a room or appointment id, never more.
const shortId = (id) => String(id || "").slice(0, 8);

// ON in dev/e2e by default. In production, ON only when there's somewhere to
// email — DIRECT_CALL_ALERTS_ENABLED=true forces it on regardless (e.g. to
// use only the in-app badge without email), and =false always turns it off.
function alertsEnabled() {
  const explicit = String(process.env.DIRECT_CALL_ALERTS_ENABLED || "").toLowerCase();
  if (explicit === "true") return true;
  if (explicit === "false") return false;
  if (process.env.NODE_ENV === "production") return !!process.env.DIRECT_CALL_ALERT_EMAILS;
  return true;
}

function maxEmailsPerHour() {
  const configured = Number(process.env.DIRECT_CALL_ALERT_MAX_PER_HOUR);
  return Number.isInteger(configured) && configured > 0 ? configured : MAX_EMAILS_PER_HOUR;
}

function alertRecipients() {
  return String(process.env.DIRECT_CALL_ALERT_EMAILS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// Dependency-injected so unit tests can supply a fake model / mailer instead
// of touching Mongo or SMTP. server.js constructs the real one at startup.
function createAlertEngine({
  AlertModel,
  sendEmailFn,
  // The admin calls LIST for "direct" or "appointment": a link without an id.
  buildListUrl,
  // Resolves false for an appointment id that does not exist, so a made-up id
  // cannot produce an email.
  appointmentExistsFn,
  // Looked up only when an alert is actually about to be raised (rare —
  // after debounce), never on the hot per-event path, so a DB round trip
  // here can't add latency to every join/retry/etc.
  roomLookupFn,
  now = () => Date.now(),
  // Overridable only so tests can use short windows instead of the real
  // 10min/5min/60s — server.js always uses the module defaults.
  debounceMs = DEBOUNCE_MS,
  retryWindowMs = RETRY_WINDOW_MS,
  retryThreshold = RETRY_THRESHOLD,
  autoRetryThreshold = AUTO_RETRY_THRESHOLD,
  neverConnectedMs = NEVER_CONNECTED_MS,
  cantJoinMs = CANT_JOIN_MS,
} = {}) {
  const lastAlertAtByRoom = new Map();
  const retryTimestampsByRoom = new Map(); // manual taps
  const autoRetryTimestampsByRoom = new Map();
  const connectTimerByRoom = new Map();
  const connectedRooms = new Set();
  const cantJoinTimers = new Map(); // room key + party
  const refusedByRoom = new Map();
  const signalErrorsByRoom = new Map();
  let emailTimes = [];

  // Direct rooms keep their bare id as the key; appointments are prefixed.
  const keyFor = (kind, id) => (kind === "appointment" ? `appointment:${id}` : String(id));

  function isDebounced(key) {
    const last = lastAlertAtByRoom.get(key);
    return typeof last === "number" && now() - last < debounceMs;
  }

  // One slot of the hourly budget for all rooms together.
  function takeEmailSlot() {
    emailTimes = emailTimes.filter((t) => now() - t < HOUR_MS);
    if (emailTimes.length >= maxEmailsPerHour()) return false;
    emailTimes.push(now());
    return true;
  }

  // Persists the alert (direct rooms only) and sends the email. Awaits its own
  // work (so tests can assert on it deterministically) — every call site below
  // invokes it without awaiting, which is what makes it fire-and-forget.
  async function raise(type, { kind = "direct", roomId, doctorName = "", message, detail } = {}) {
    const key = keyFor(kind, roomId);
    if (!roomId || isDebounced(key)) return false;
    // Rooms that stopped alerting long ago are forgotten.
    for (const [k, at] of lastAlertAtByRoom) if (now() - at >= debounceMs) lastAlertAtByRoom.delete(k);
    lastAlertAtByRoom.set(key, now());

    if (kind === "appointment" && appointmentExistsFn) {
      try {
        if (!(await appointmentExistsFn(roomId))) return false;
      } catch {
        // The database is the likely problem being reported: send it anyway.
      }
    }

    let resolvedDoctorName = doctorName;
    if (kind === "direct") {
      if (!resolvedDoctorName && roomLookupFn) {
        try {
          resolvedDoctorName = (await roomLookupFn(roomId))?.doctorName || "";
        } catch {
          resolvedDoctorName = "";
        }
      }
      try {
        await AlertModel.create({ roomId, type, message, doctorName: resolvedDoctorName, detail });
      } catch (err) {
        console.warn("[direct-call-alerts] failed to persist alert:", err.message);
      }
    }

    const recipients = alertRecipients();
    if (recipients.length && sendEmailFn) {
      if (!takeEmailSlot()) {
        console.warn(`[direct-call-alerts] hourly email limit reached; not sent: ${type} room=${shortId(roomId)}`);
        return true;
      }
      const listUrl = buildListUrl ? buildListUrl(kind) : "";
      const label = kind === "appointment" ? "Appointment call" : "Direct call";
      try {
        await sendEmailFn({
          to: recipients.join(","),
          subject: `Humancare Connect — ${label} alert: ${message}`,
          text: [
            message,
            `${kind === "appointment" ? "Appointment" : "Room"}: ${shortId(roomId)}`,
            resolvedDoctorName ? `Doctor: ${resolvedDoctorName}` : "",
            `Time: ${new Date(now()).toISOString()}`,
            listUrl ? `Calls: ${listUrl}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        });
      } catch (err) {
        console.warn("[direct-call-alerts] failed to send alert email:", err.message);
      }
    }
    return true;
  }

  function clearNeverConnectedTimer(roomId) {
    const timer = connectTimerByRoom.get(roomId);
    if (timer) {
      clearTimeout(timer);
      connectTimerByRoom.delete(roomId);
    }
  }

  function armNeverConnected(key, ctx) {
    if (connectedRooms.has(key) || connectTimerByRoom.has(key)) return;
    const timer = setTimeout(() => {
      connectTimerByRoom.delete(key);
      if (connectedRooms.has(key)) return;
      void raise("never_connected", {
        ...ctx,
        message: "Both participants joined but the call never connected.",
        detail: { waitedMs: neverConnectedMs },
      });
    }, neverConnectedMs);
    timer.unref?.();
    connectTimerByRoom.set(key, timer);
  }

  function clearCantJoin(key, party) {
    const id = `${key}|${party}`;
    clearTimeout(cantJoinTimers.get(id));
    cantJoinTimers.delete(id);
  }

  // Adds one occurrence; true when the room reached the threshold in the window.
  function countInWindow(map, key, windowMs) {
    const times = (map.get(key) || []).filter((t) => now() - t < windowMs);
    times.push(now());
    map.set(key, times);
    return times.length >= PROBLEM_THRESHOLD;
  }

  function joinRefused({ kind = "direct", roomId, party, reason } = {}) {
    if (!alertsEnabled() || !roomId || !ACTIONABLE_REFUSALS[kind]?.has(reason)) return;
    const key = keyFor(kind, roomId);
    if (countInWindow(refusedByRoom, key, REFUSED_WINDOW_MS)) {
      void raise("signaling_errors", { kind, roomId, message: "Joining this call was refused repeatedly.", detail: { reason } });
    }
    const id = `${key}|${party}`;
    if (cantJoinTimers.has(id)) return;
    const timer = setTimeout(() => {
      cantJoinTimers.delete(id);
      void raise("cant_join", {
        kind,
        roomId,
        message: "A participant has not been able to join for 30 seconds.",
        detail: { reason },
      });
    }, cantJoinMs);
    timer.unref?.();
    cantJoinTimers.set(id, timer);
  }

  function joinSucceeded({ kind = "direct", roomId, party } = {}) {
    clearCantJoin(keyFor(kind, roomId), party);
  }

  function notInRoom({ kind = "direct", roomId } = {}) {
    if (!alertsEnabled() || !roomId) return;
    if (countInWindow(signalErrorsByRoom, keyFor(kind, roomId), SIGNAL_ERROR_WINDOW_MS)) {
      void raise("signaling_errors", { kind, roomId, message: "Call signals from this room were rejected repeatedly (not_in_room)." });
    }
  }

  // The leave grace period ran out while the other participant was still there.
  function droppedOut({ kind = "direct", roomId } = {}) {
    if (!alertsEnabled()) return;
    void raise("dropped_out", { kind, roomId, message: "A participant dropped out of the call and did not come back." });
  }

  // Appointment calls: both are in the room / media connected / someone left.
  const appointmentBothIn = (roomId) => {
    if (alertsEnabled()) armNeverConnected(keyFor("appointment", roomId), { kind: "appointment", roomId });
  };
  const appointmentConnected = (roomId) => {
    const key = keyFor("appointment", roomId);
    connectedRooms.add(key);
    clearNeverConnectedTimer(key);
  };
  const appointmentWaitOver = (roomId) => clearNeverConnectedTimer(keyFor("appointment", roomId));
  const appointmentEnded = (roomId) => cleanupRoom(keyFor("appointment", roomId));

  // The 10-minute limit per room deliberately survives this.
  function cleanupRoom(roomId) {
    retryTimestampsByRoom.delete(roomId);
    refusedByRoom.delete(roomId);
    signalErrorsByRoom.delete(roomId);
    autoRetryTimestampsByRoom.delete(roomId);
    connectedRooms.delete(roomId);
    clearNeverConnectedTimer(roomId);
  }

  // ctx: { roomId, doctorName, seatCount, extra } — called for every
  // logDirectRoom() event. Never throws.
  function onEvent(type, ctx = {}) {
    if (!alertsEnabled()) return;
    const { roomId, extra = {}, doctorName = "", seatCount } = ctx;
    if (!roomId) return;

    try {
      if (type === "rejected" && (extra.reason === "full" || extra.reason === "full_toctou")) {
        void raise("room_full", {
          roomId,
          doctorName,
          message: "A join attempt was rejected because the meeting was full.",
          detail: { reason: extra.reason },
        });
        return;
      }

      if (type === "manual_retry" || type === "auto_reconnect") {
        const manual = type === "manual_retry";
        const byRoom = manual ? retryTimestampsByRoom : autoRetryTimestampsByRoom;
        const timestamps = (byRoom.get(roomId) || []).filter(
          (t) => now() - t < retryWindowMs,
        );
        timestamps.push(now());
        byRoom.set(roomId, timestamps);
        if (timestamps.length >= (manual ? retryThreshold : autoRetryThreshold)) {
          void raise("repeated_retries", {
            roomId,
            doctorName,
            message: manual
              ? `Retry tapped ${timestamps.length} times within 5 minutes.`
              : `${timestamps.length} automatic reconnect attempts within 5 minutes.`,
            detail: { retryCount: timestamps.length, trigger: manual ? "manual" : "automatic" },
          });
        }
        return;
      }

      if (type === "joined" && seatCount >= 2) {
        armNeverConnected(roomId, { roomId, doctorName });
        return;
      }

      if (type === "connected") {
        connectedRooms.add(roomId);
        clearNeverConnectedTimer(roomId);
        return;
      }

      // A participant leaving mid-wait shouldn't leave a stale timer ticking
      // toward an alert about a call nobody is still trying to have.
      if (type === "seat_reservation_expired" || type === "disconnected" || type === "seat_released") {
        clearNeverConnectedTimer(roomId);
      }
    } catch (err) {
      console.warn("[direct-call-alerts] onEvent failed:", err.message);
    }
  }

  return {
    onEvent,
    raise,
    cleanupRoom,
    alertsEnabled,
    joinRefused,
    joinSucceeded,
    notInRoom,
    droppedOut,
    appointmentBothIn,
    appointmentConnected,
    appointmentWaitOver,
    appointmentEnded,
  };
}

module.exports = {
  createAlertEngine,
  alertsEnabled,
  alertRecipients,
  DEBOUNCE_MS,
  RETRY_WINDOW_MS,
  RETRY_THRESHOLD,
  NEVER_CONNECTED_MS,
  CANT_JOIN_MS,
  MAX_EMAILS_PER_HOUR,
};
