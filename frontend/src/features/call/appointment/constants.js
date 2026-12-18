// Moved unchanged from pages/VideoCall.jsx (Phase 2, move only). Timing, limits and flags of the appointment call.
import { isAdaptiveVideoEnabled, isVideoPauseEnabled } from "../../../utils/adaptiveVideo";
import { flagEnabled } from "../../../utils/featureFlags";
import { retryRejoinEnabled } from "../../../utils/retryRejoin";
import { mediaHealthEnabled } from "../../../utils/mediaHealth";
import { restartNoticeEnabled } from "../../../utils/restartNotice";
import { precallBlockEnabled } from "../../../utils/mediaGate";
import { permissionHelpEnabled } from "../../../utils/permissionHelp";

export const BITRATE_PROFILE = {
  cameraVideo: Number(import.meta.env.VITE_RTC_CAMERA_BITRATE || 1_200_000),
  screenShareVideo: Number(
    import.meta.env.VITE_RTC_SCREEN_BITRATE || 2_000_000,
  ),
  voiceAudio: Number(import.meta.env.VITE_RTC_AUDIO_BITRATE || 64_000),
};

export const ADAPTIVE_VIDEO_ENABLED = isAdaptiveVideoEnabled(import.meta.env.VITE_RTC_ADAPTIVE_VIDEO);
export const VIDEO_PAUSE_ENABLED = ADAPTIVE_VIDEO_ENABLED && isVideoPauseEnabled(import.meta.env.VITE_RTC_VIDEO_PAUSE);

// The camera's normal tuning, restored after a weak spell.
export const FULL_CAMERA_TUNING = {
  maxBitrate: BITRATE_PROFILE.cameraVideo,
  maxFramerate: 30,
  degradationPreference: "maintain-resolution",
};

export const ICE_RESTART_DELAY_MS = Number(
  import.meta.env.VITE_RTC_ICE_RESTART_DELAY_MS || 2500,
);

export const CONNECTION_FAIL_TIMEOUT_MS = Number(
  import.meta.env.VITE_RTC_CONNECT_TIMEOUT_MS || 25000,
);

export const ICE_MAX_RECOVERY_ATTEMPTS = Number(
  import.meta.env.VITE_RTC_ICE_MAX_RECOVERY_ATTEMPTS || 4,
);

export const ICE_RECOVERY_COOLDOWN_MS = Number(
  import.meta.env.VITE_RTC_ICE_RECOVERY_COOLDOWN_MS || 30000,
);

// How long we wait for a video-answer after sending an offer before treating
// it as lost. Without this, a dropped/never-arriving answer (very likely
// exactly during a network switch or a peer's page reload) leaves the offer
// sender permanently stuck in "have-local-offer" — every later
// renegotiation attempt (peer-joined, ICE restart, socket reconnect) all
// funnel through createAndSendOffer, which refuses to run unless
// signalingState is "stable". Nothing else in the app ever rolls back a
// self-initiated offer, so without this timeout that stuck state is
// permanent until the page is reloaded.
export const OFFER_ANSWER_TIMEOUT_MS = Number(
  import.meta.env.VITE_RTC_OFFER_ANSWER_TIMEOUT_MS || 8000,
);

// How long a freshly (re)built RTCPeerConnection is protected from being
// torn down again by handlePeerJoined's resumedCall-triggered rebuild check
// (see that check's own comment for why it has to exist at all). Rejoining
// the room — which every (re)build's own effect setup does — makes the
// server echo "peer-joined" straight back to the same socket whenever a
// peer is present, carrying resumedCall:true; that echo arrives well before
// a brand-new pc has any realistic chance to negotiate (the doctor never
// self-initiates an offer, and the patient's own offer waits on a fresh
// getUserMedia() call first). Without this grace window, that echo alone
// re-satisfies "resumed but not yet healthy" and tears the pc down again
// before it ever gets a chance to connect — an unbounded rebuild cascade.
// Long enough to cover a normal offer/answer + ICE round trip; the existing
// connection watchdog / reconnect-stall / ICE-restart machinery remains the
// safety net for a pc that's still unhealthy after this window elapses.
export const REBUILD_GRACE_MS = Number(
  import.meta.env.VITE_RTC_REBUILD_GRACE_MS || 5000,
);

export const STATS_INTERVAL_MS = Number(
  import.meta.env.VITE_RTC_STATS_INTERVAL_MS || 30000,
);

// ── Rebuild coordination (requestPcRebuild) ──────────────────────────────
// An orphaned answer (offerId mismatch, or arriving while not in
// "have-local-offer") is normal fallout from ordinary offer/answer glare in
// perfect negotiation — most resolve themselves. Only treat it as a broken
// session if the pc is *still* unhealthy this long after.
export const ORPHANED_ANSWER_RECHECK_MS = 4000;

// Inbound-media watchdog cadence. Deliberately separate from
// STATS_INTERVAL_MS (30s quality telemetry, which also only starts once the
// pc is already connected) — the watchdog must run from pc creation to cover
// a pc that never connects, and needs a tight enough tick to act in ~10s.
export const MEDIA_WATCHDOG_INTERVAL_MS = 5000;

// A pc stuck in "new"/"connecting" this long (with a peer present and local
// media ready) is treated as stalled even though no state-change event fired.
export const MEDIA_STALL_NEVER_CONNECTED_MS = 10000;

// Quiet period after a watchdog-triggered rebuild — a fresh pc needs real
// time to reconnect and start flowing media, and re-triggering off its own
// still-connecting state would be exactly the rebuild loop this prevents.
export const MEDIA_STALL_COOLDOWN_MS = 25000;

// Rate limit on *automatic* rebuilds only. Manual Retry is exempt: a person
// tapping the button is explicit intent, not a runaway loop.
export const AUTO_REBUILD_MAX_COUNT = 3;

export const AUTO_REBUILD_WINDOW_MS = 60000;

// How long a rebuild request waits for the effect to actually re-run before
// the "rebuild in progress" flag is force-cleared (covers the effect
// early-returning, e.g. session ended or ICE config unavailable).
export const REBUILD_IN_PROGRESS_SAFETY_MS = 5000;

// A stashed offer (the one that revealed a stale pc) is only worth replaying
// onto the rebuilt pc if it's still fresh — the peer re-offers on its own
// answer timeout otherwise.
export const PENDING_OFFER_MAX_AGE_MS = 15000;

// How long the manual "Retry" button (after a camera/mic error) waits for
// getUserMedia before giving up and putting the error + Retry UI back —
// longer than MEDIA_ACQUIRE_TIMEOUT_MS (join time) since this is a single
// explicit, already-visible user action rather than a silent background one.
export const RETRY_MEDIA_PERMISSIONS_TIMEOUT_MS = 10000;

// Doctor-side automatic rebuilds first ask the patient to rebuild too, then
// wait this long for its fresh offer before rebuilding alone (covers a
// client that doesn't know the "request-peer-rebuild" event).
export const PEER_REBUILD_WAIT_MS = 6000;

// The manual Retry button stays disabled/"Reconnecting…" until the new
// connection is healthy or this long passes, whichever comes first.
export const MANUAL_RECONNECT_HOLD_MS = 5000;

// Announced in join-appointment-room (see emitOnlineAndJoinRoom). Keep in
// sync with what the client actually implements.
// Internal video events that also go on the admin call report.
export const REPORTED_VIDEO_EVENTS = {
  ice_restart_offer_sent: "ice_restart",
  ice_connection_failed: "ice_failed",
};

export const WEB_CLIENT_CAPABILITIES = { peerRebuild: true, iceRestart: true };

export const DOCTOR_ICE_RESTART_ENABLED = flagEnabled(import.meta.env.VITE_RTC_DOCTOR_ICE_RESTART);

export const KEEP_LIVE_CALL_ENABLED = flagEnabled(import.meta.env.VITE_RTC_KEEP_LIVE_CALL);
export const RETRY_REJOIN_ENABLED = retryRejoinEnabled(import.meta.env.VITE_RTC_RETRY_REJOIN);
export const MEDIA_HEALTH_ENABLED = mediaHealthEnabled(import.meta.env.VITE_RTC_MEDIA_HEALTH);
export const RESTART_NOTICE_ENABLED = restartNoticeEnabled(import.meta.env.VITE_RTC_RESTART_NOTICE);

export const PRECALL_CHECK_ENABLED = flagEnabled(import.meta.env.VITE_RTC_PRECALL_CHECK);
// Joining is held while a failed camera or microphone is shown, until the user
// picks how to go on. OFF unless VITE_RTC_PRECALL_BLOCK=1.
export const PRECALL_BLOCK_ENABLED = precallBlockEnabled(import.meta.env.VITE_RTC_PRECALL_BLOCK);
// In the call: an "Allow microphone and camera" banner when access is blocked, and a
// notice when the other person's audio is silent (off or blocked). OFF unless
// VITE_RTC_INCALL_PERMISSION_HELP=1.
export const INCALL_PERMISSION_HELP_ENABLED = permissionHelpEnabled(import.meta.env.VITE_RTC_INCALL_PERMISSION_HELP);
// No inbound audio packets for this long = their microphone is off or blocked.
export const PEER_AUDIO_SILENT_MS = 4500;

// Doctor-side downgrade for a peer that lacks peerRebuild (an older mobile
// build): instead of rebuilding the doctor's pc — which that peer could not
// follow, since it can't apply an answer carrying a new DTLS fingerprint —
// the doctor asks it for an ICE restart and rechecks after this long (enough
// for the 5s media watchdog to take at least two samples on the restarted pc).
export const OLD_PEER_ICE_RESTART_RECHECK_MS = 10000;

// After this many reconnect-stall episodes in a row without a successful
// reconnect in between, the automatic ICE-restart machinery is clearly not
// going to resolve this on its own — stop presenting the stall banner as a
// "still working on it, hang tight" message and offer an explicit way out
// instead of retrying silently forever.
export const MAX_RECONNECT_STALL_RETRIES = 3;

// How many consecutive failed token-refresh heartbeat attempts (a single
// attempt fires every 4 minutes — see the heartbeat effect) are tolerated
// silently before treating the session as no longer authenticatable, when
// each failure was itself ambiguous (a network blip, a transient 5xx — not
// a definitive "this refresh token is invalid" rejection, which is acted on
// immediately regardless of this count). Keeps a single dropped request
// from tearing down an otherwise-healthy call, while still bounding how
// long the app silently retries a session that may genuinely be dead.
export const AUTH_REFRESH_FAILURE_THRESHOLD = 2;

// First line of defense against a stuck Enter key / paste-loop flooding
// chat — the server has its own rate limit (see backend/utils/socketRateLimit.js),
// this just keeps the UI itself from firing faster than a human can type.
export const CHAT_SEND_COOLDOWN_MS = 300;

// logVideoEvent silently dropped telemetry whenever the socket was
// disconnected — exactly the events most useful for debugging what
// happened around a disconnect. Cap how many get queued for replay on
// reconnect so a long outage can't grow this without bound.
export const TELEMETRY_QUEUE_MAX = 50;
