// Weak network: send a smaller picture instead of letting the call break up.
// Only the outgoing camera video is ever changed - never audio, never a screen
// share. Pure logic; useAdaptiveVideo.js drives it.

// Off unless the build explicitly turns it on.
export const isAdaptiveVideoEnabled = (value) => value === "true" || value === "1";
// VITE_RTC_VIDEO_PAUSE, off unless set; it works only with adaptive video on.
export const isVideoPauseEnabled = (value) => value === "true" || value === "1";

// Still bad this long at the lowest picture: stop sending video, keep the sound.
export const PAUSE_AFTER_MS = 15_000;
// After "turn video back on", leave it on at least this long.
export const NO_PAUSE_AFTER_MANUAL_MS = 60_000;

// What the other side is told about our camera. A paused or stopped camera also
// says "off", so clients that know nothing more never read it as a stall.
export const videoStateMessage = ({ userOff = false, stopped = false, paused = false }) => ({
  isCamOff: Boolean(userOff || stopped || paused),
  ...(stopped ? { stopped: true } : {}),
  ...(paused ? { videoPaused: true } : {}),
});

// Level 0 is the page's normal quality.
export const VIDEO_LEVELS = [
  null,
  { maxBitrate: 600_000, scale: 1.5, maxFramerate: 24 },
  { maxBitrate: 300_000, scale: 2, maxFramerate: 20 },
  { maxBitrate: 150_000, scale: 4, maxFramerate: 15 },
];

export const DOWN_AFTER_MS = 10_000;
export const UP_AFTER_MS = 30_000;
export const UP_AFTER_MAX_MS = 240_000;
// Dropping again this soon after stepping up means the step up was too early.
export const FLAP_MS = 60_000;
// A longer silence (hidden tab, reconnect) proves nothing about the network.
export const SAMPLE_GAP_MS = 8_000;

const finite = (v) => typeof v === "number" && Number.isFinite(v);

// How OUR media is arriving, as the other side reports it back (RTCP).
// `kind` limits it to one medium: while video is paused its old report lingers.
export function sendingStats(report, kind) {
  let loss = null;
  let rttMs = null;
  report.forEach((r) => {
    if (r.type !== "remote-inbound-rtp") return;
    if (kind && (r.kind ?? r.mediaType) !== kind) return;
    if (finite(r.fractionLost)) loss = Math.max(loss ?? 0, r.fractionLost);
    if (finite(r.roundTripTime)) rttMs = Math.max(rttMs ?? 0, r.roundTripTime * 1000);
  });
  return { loss, rttMs };
}

// update(now, { loss, rttMs }) -> { level, offerAudioOnly }, and with
// videoPause also { paused }.
export function createAdaptiveVideo({ videoPause = false } = {}) {
  let paused = false;
  let manual = false; // the person chose audio only: never resume by ourselves
  let bottomSince = null;
  let noPauseUntil = 0;
  let resumedAt = null;
  let level = 0;
  let offerAudioOnly = false;
  let badSince = null;
  let goodSince = null;
  let lastAt = null;
  let lastUpAt = null;
  let upWait = UP_AFTER_MS;

  // Forget the running timers, keep the level.
  const pause = () => {
    badSince = null;
    goodSince = null;
    lastAt = null;
    bottomSince = null;
  };
  const state = () => (videoPause ? { level, offerAudioOnly, paused } : { level, offerAudioOnly });

  return {
    pause,
    audioOnly() {
      if (!videoPause) return;
      paused = true;
      manual = true;
    },
    videoOn(now) {
      if (!videoPause) return;
      paused = false;
      manual = false;
      bottomSince = null;
      goodSince = null;
      offerAudioOnly = false;
      noPauseUntil = now + NO_PAUSE_AFTER_MANUAL_MS;
    },
    update(now, { loss, rttMs }) {
      if (lastAt !== null && now - lastAt > SAMPLE_GAP_MS) pause();
      lastAt = now;

      const bad = (loss !== null && loss > 0.05) || (rttMs !== null && rttMs > 400);
      const good =
        !bad &&
        (loss !== null || rttMs !== null) &&
        (loss === null || loss < 0.02) &&
        (rttMs === null || rttMs < 250);

      if (paused) {
        if (manual || !good) goodSince = null;
        else {
          goodSince ??= now;
          if (now - goodSince >= upWait) {
            // Back at the lowest picture; the usual steps go up from there.
            paused = false;
            offerAudioOnly = false;
            resumedAt = now;
            goodSince = now;
            badSince = null;
          }
        }
        return state();
      }

      if (bad) {
        goodSince = null;
        badSince ??= now;
        if (now - badSince >= DOWN_AFTER_MS) {
          badSince = now;
          if (level < VIDEO_LEVELS.length - 1) {
            level += 1;
            if (lastUpAt !== null && now - lastUpAt < FLAP_MS) upWait = Math.min(upWait * 2, UP_AFTER_MAX_MS);
            lastUpAt = null;
          } else {
            offerAudioOnly = true;
          }
        }
      } else if (good) {
        badSince = null;
        goodSince ??= now;
        if (level > 0 && now - goodSince >= upWait) {
          goodSince = now;
          lastUpAt = now;
          level -= 1;
          offerAudioOnly = false;
        } else if (level === 0 && now - goodSince >= UP_AFTER_MAX_MS) {
          upWait = UP_AFTER_MS; // long stable: forget the earlier flapping
        }
      } else {
        // In between: neither step.
        badSince = null;
        goodSince = null;
      }
      if (videoPause) {
        if (bad && level === VIDEO_LEVELS.length - 1) {
          bottomSince ??= now;
          if (now - bottomSince >= PAUSE_AFTER_MS && now >= noPauseUntil) {
            paused = true;
            bottomSince = null;
            goodSince = null;
            // Paused again soon after resuming: wait longer next time.
            if (resumedAt !== null && now - resumedAt < FLAP_MS) upWait = Math.min(upWait * 2, UP_AFTER_MAX_MS);
          }
        } else {
          bottomSince = null;
        }
      }
      return state();
    },
  };
}

// Senders currently held below their normal quality.
const lowered = new WeakSet();

const assign = (target, key, value) => {
  if (value === undefined) delete target[key];
  else target[key] = value;
};

// Senders we have stopped.
const held = new WeakSet();

// Stops or restarts sending on a VIDEO sender only; the track, the local preview
// and the negotiation are left as they are. An audio sender is never touched.
export async function applyVideoPause(sender, pause) {
  if (sender?.track?.kind !== "video" || !sender.getParameters || !sender.setParameters) return false;
  if (!pause && !held.has(sender)) return false;
  const params = sender.getParameters();
  const encoding = params?.encodings?.[0];
  if (!encoding) return false;
  const changed = (encoding.active !== false) === Boolean(pause);
  if (changed) {
    encoding.active = !pause;
    await sender.setParameters(params);
  }
  if (pause) held.add(sender);
  else held.delete(sender);
  return changed;
}

// Applies a level to the camera sender; true if something was changed. `full`
// is the page's normal tuning. Safe to call repeatedly: it re-applies after
// anything else (rebuild, camera restore) has reset the sender, and leaves a
// sender it never lowered alone.
export async function applyVideoLevel(sender, level, full = {}) {
  if (!sender?.track || !sender.getParameters || !sender.setParameters) return false;
  const target = VIDEO_LEVELS[level];
  if (!target && !lowered.has(sender)) return false;

  const params = sender.getParameters();
  const encoding = params?.encodings?.[0];
  if (!encoding) return false;

  const maxBitrate = target ? Math.min(target.maxBitrate, full.maxBitrate ?? Infinity) : full.maxBitrate;
  const scale = target ? target.scale : 1;
  const maxFramerate = target ? target.maxFramerate : full.maxFramerate;
  if (
    target &&
    encoding.maxBitrate === maxBitrate &&
    encoding.scaleResolutionDownBy === scale &&
    encoding.maxFramerate === maxFramerate
  ) {
    return false;
  }

  assign(encoding, "maxBitrate", maxBitrate);
  assign(encoding, "maxFramerate", maxFramerate);
  encoding.scaleResolutionDownBy = scale;
  assign(params, "degradationPreference", target ? "balanced" : full.degradationPreference);
  await sender.setParameters(params);

  if (target) lowered.add(sender);
  else lowered.delete(sender);
  return true;
}
