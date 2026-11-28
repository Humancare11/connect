// Weak network: send a smaller picture instead of letting the call break up.
// Only the outgoing camera video is ever changed - never audio, never a screen
// share. Pure logic; useAdaptiveVideo.js drives it.

// Off unless the build explicitly turns it on.
export const isAdaptiveVideoEnabled = (value) => value === "true";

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
export function sendingStats(report) {
  let loss = null;
  let rttMs = null;
  report.forEach((r) => {
    if (r.type !== "remote-inbound-rtp") return;
    if (finite(r.fractionLost)) loss = Math.max(loss ?? 0, r.fractionLost);
    if (finite(r.roundTripTime)) rttMs = Math.max(rttMs ?? 0, r.roundTripTime * 1000);
  });
  return { loss, rttMs };
}

// update(now, { loss, rttMs }) -> { level, offerAudioOnly }
export function createAdaptiveVideo() {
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
  };

  return {
    pause,
    update(now, { loss, rttMs }) {
      if (lastAt !== null && now - lastAt > SAMPLE_GAP_MS) pause();
      lastAt = now;

      const bad = (loss !== null && loss > 0.05) || (rttMs !== null && rttMs > 400);
      const good =
        !bad &&
        (loss !== null || rttMs !== null) &&
        (loss === null || loss < 0.02) &&
        (rttMs === null || rttMs < 250);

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
      return { level, offerAudioOnly };
    },
  };
}

// Senders currently held below their normal quality.
const lowered = new WeakSet();

const assign = (target, key, value) => {
  if (value === undefined) delete target[key];
  else target[key] = value;
};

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
