// Fast recovery of a direct call after a network change (WiFi <-> mobile data,
// LAN -> WiFi). Only used by DirectVideoCall; the shared socket (socket.js) and
// the appointment call are not touched by it.
//
// What it adds to the recovery that already exists in the page:
//   * more triggers: "offline"/"online", navigator.connection "change", and an ICE
//     state of disconnected/failed that lasts more than ICE_DISCONNECTED_MS;
//   * the order is always: probe the socket -> reconnect it if dead -> wait until
//     the server has confirmed the room join -> only then, if ICE is still not
//     connected, restart ICE (the initiator sends the offer, the guest asks);
//   * at most one recovery per MIN_GAP_MS. A trigger inside that window is not
//     lost: it is deferred to the end of the window (a flapping network still
//     ends with one recovery after the last flip).
// It never touches media tracks: recovery is socket + signaling + ICE restart only.

export const MIN_GAP_MS = 10_000;
export const ICE_DISCONNECTED_MS = 2000;
export const DEBOUNCE_MS = 500;
export const CONFIRM_WAIT_MS = 15_000;
export const CONFIRM_POLL_MS = 250;

// Build-time flag. Unset means OFF, so a build that does not ask for it behaves
// exactly as before. "1"/"true"/"on" turns it on.
export function fastReconnectEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

export function createNetworkRecovery({
  enabled = true,
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (t) => clearTimeout(t),
  isOnline = () => true,
  probeSocket, // () => Promise<boolean>
  reconnectSocket, // () => void  (disconnect + connect)
  isJoinConfirmed, // () => boolean (signaling gate open for the current socket)
  isIceHealthy, // () => boolean
  restartIce, // () => void  (initiator: offer, guest: request)
  isCallActive = () => true,
  log = () => {},
  minGapMs = MIN_GAP_MS,
  iceDisconnectedMs = ICE_DISCONNECTED_MS,
  debounceMs = DEBOUNCE_MS,
  confirmWaitMs = CONFIRM_WAIT_MS,
} = {}) {
  let lastStartAt = -Infinity;
  let running = false;
  let rerun = false;
  let debounceTimer = null;
  let deferTimer = null;
  let iceTimer = null;
  let disposed = false;
  let runs = 0;

  const clearAll = () => {
    for (const t of [debounceTimer, deferTimer, iceTimer]) if (t) clearTimer(t);
    debounceTimer = deferTimer = iceTimer = null;
  };

  const waitConfirmed = () =>
    new Promise((resolve) => {
      const startedAt = now();
      const poll = () => {
        if (disposed) return resolve(false);
        if (isJoinConfirmed()) return resolve(true);
        if (now() - startedAt >= confirmWaitMs) return resolve(false);
        setTimer(poll, CONFIRM_POLL_MS);
      };
      poll();
    });

  async function run(reason) {
    if (disposed || !isCallActive()) return;
    if (running) {
      rerun = true;
      return;
    }
    if (!isOnline()) {
      // Nothing can be sent, so this is not a recovery run and does not use up
      // the rate limit. The "online" event starts the real one.
      log("offline_wait", { reason });
      return;
    }
    running = true;
    lastStartAt = now();
    runs += 1;
    log("start", { reason, run: runs });
    try {
      const alive = await probeSocket();
      if (disposed) return;
      if (!alive) {
        log("socket_dead", { reason });
        reconnectSocket();
      }
      const confirmed = await waitConfirmed();
      if (disposed) return;
      if (!confirmed) {
        log("join_not_confirmed", { reason });
        // Still broken: try again at the end of the rate-limit window.
        if (!isIceHealthy()) schedule("retry_unconfirmed");
        return;
      }
      if (isIceHealthy()) {
        log("done_without_restart", { reason });
        return;
      }
      log("ice_restart", { reason });
      restartIce();
    } catch (err) {
      log("error", { message: String(err?.message || err) });
    } finally {
      running = false;
      if (rerun && !disposed) {
        rerun = false;
        schedule("rerun");
      }
    }
  }

  // Applies the rate limit: runs now, or once at the end of the window.
  function schedule(reason) {
    if (disposed || !enabled) return;
    const wait = lastStartAt + minGapMs - now();
    if (wait <= 0) {
      void run(reason);
      return;
    }
    if (deferTimer) {
      log("coalesced", { reason });
      return;
    }
    log("deferred", { reason, inMs: wait });
    deferTimer = setTimer(() => {
      deferTimer = null;
      void run(`${reason}_deferred`);
    }, wait);
  }

  function trigger(reason) {
    if (disposed || !enabled) return;
    if (debounceTimer) clearTimer(debounceTimer);
    debounceTimer = setTimer(() => {
      debounceTimer = null;
      schedule(reason);
    }, debounceMs);
  }

  // Feed every iceconnectionstatechange here.
  function onIceState(state) {
    if (disposed || !enabled) return;
    if (state === "disconnected" || state === "failed") {
      if (!iceTimer) {
        iceTimer = setTimer(() => {
          iceTimer = null;
          if (!isIceHealthy()) trigger("ice_disconnected");
        }, iceDisconnectedMs);
      }
    } else if (iceTimer) {
      clearTimer(iceTimer);
      iceTimer = null;
    }
  }

  return {
    trigger,
    onIceState,
    dispose() {
      disposed = true;
      clearAll();
    },
    stats: () => ({ runs, running }),
  };
}
