// What the patient (and the doctor) see when the other person drops or leaves,
// Google Meet style (VITE_RTC_PEER_LEFT_STATES, off unless set):
//   dropped  - their socket went down: "connection dropped, waiting to reconnect"
//   left     - they pressed Leave or did not come back in time: "left, waiting to rejoin"
//   prompt   - the patient has been alone 5 min since the doctor left: "Are you still there?"
//   ended    - no answer within 60 s (or the call was ended for everyone): final screen
// Only the patient is ever ended automatically, and only after the doctor had
// been in the call and left. Waiting for the doctor's first join never ends,
// and the doctor is never ended automatically.

export function peerLeftStatesEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

export const ALONE_END_MS = 5 * 60 * 1000;
export const ALONE_PROMPT_MS = 60 * 1000;

const who = (peerRole) => (peerRole === "doctor" ? "doctor" : peerRole === "patient" ? "patient" : "other person");

// The in-call line about the other person. how: "dropped" | "left".
export function peerAwayText({ peerRole, how }) {
  const name = who(peerRole);
  if (how === "dropped") return `The ${name}'s connection dropped. Waiting for them to reconnect…`;
  return `The ${name} left the call. Waiting for the ${name} to rejoin.`;
}

// The final screen. reason: "alone" | "admin" | "completed".
export function endedCopy(reason) {
  if (reason === "admin") return { title: "Consultation ended", body: "The admin ended this consultation." };
  if (reason === "completed") return { title: "Consultation ended", body: "Your doctor has marked this consultation as complete." };
  return { title: "Consultation ended", body: "The doctor left the consultation." };
}

// Whether this side may be ended automatically when alone.
export const mayAutoEnd = ({ role, peerHadJoined }) => role === "patient" && Boolean(peerHadJoined);

// Test hook: "aloneMs,promptMs" in sessionStorage "hc-e2e-alone-ms", honoured
// only in a dev build (never in a production bundle).
export function aloneTimings({ storage, dev } = {}) {
  const fallback = { aloneMs: ALONE_END_MS, promptMs: ALONE_PROMPT_MS };
  if (!dev || !storage) return fallback;
  try {
    const raw = String(storage.getItem("hc-e2e-alone-ms") || "");
    const [a, p] = raw.split(",").map((n) => Number(n));
    if (Number.isFinite(a) && a >= 500 && Number.isFinite(p) && p >= 500) return { aloneMs: a, promptMs: p };
  } catch {
    // storage unavailable
  }
  return fallback;
}

// Alone countdown: start() when the doctor leaves, cancel() when they return,
// stillHere() when the patient answers the prompt (starts the 5 min again).
// onPrompt(secondsLeft) is called when the prompt opens and every second after;
// onEnd() once the prompt runs out.
export function createAloneTimer({
  aloneMs = ALONE_END_MS,
  promptMs = ALONE_PROMPT_MS,
  onPrompt = () => {},
  onEnd = () => {},
  // Wrapped: window.setTimeout called as a method of another object throws
  // "Illegal invocation" in browsers.
  timers = {
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    setInterval: (fn, ms) => setInterval(fn, ms),
    clearInterval: (id) => clearInterval(id),
  },
  now = () => Date.now(),
} = {}) {
  let aloneTimer = null;
  let tick = null;
  let promptEndsAt = 0;

  const clear = () => {
    if (aloneTimer) timers.clearTimeout(aloneTimer);
    if (tick) timers.clearInterval(tick);
    aloneTimer = null;
    tick = null;
    promptEndsAt = 0;
  };

  const openPrompt = () => {
    aloneTimer = null;
    promptEndsAt = now() + promptMs;
    onPrompt(Math.ceil(promptMs / 1000));
    tick = timers.setInterval(() => {
      const left = promptEndsAt - now();
      if (left <= 0) {
        clear();
        onEnd();
        return;
      }
      onPrompt(Math.ceil(left / 1000));
    }, 1000);
  };

  const arm = () => {
    clear();
    aloneTimer = timers.setTimeout(openPrompt, aloneMs);
  };

  return {
    // Starts the countdown if it is not already running.
    start() {
      if (aloneTimer || tick) return;
      arm();
    },
    stillHere() {
      if (aloneTimer || tick) arm();
    },
    cancel: clear,
    get running() {
      return Boolean(aloneTimer || tick);
    },
    get prompting() {
      return Boolean(tick);
    },
  };
}
