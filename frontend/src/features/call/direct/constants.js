// Moved unchanged from pages/DirectVideoCall.jsx (Phase 2, move only). Timing, limits and flags of the direct (guest) call. Not merged with the appointment call's constants: several have different values.
import { flagEnabled } from "../../../utils/featureFlags";
import { isAdaptiveVideoEnabled, isVideoPauseEnabled } from "../../../utils/adaptiveVideo";
import { glareFixEnabled } from "../../../utils/offerGlare";
import { precallBlockEnabled } from "../../../utils/mediaGate";
import { permissionHelpEnabled } from "../../../utils/permissionHelp";
import { retryRejoinEnabled } from "../../../utils/retryRejoin";
import { mediaHealthEnabled } from "../../../utils/mediaHealth";
import { restartNoticeEnabled } from "../../../utils/restartNotice";

// How long the Retry button stays disabled after a tap.
export const MANUAL_RETRY_GUARD_MS = 10_000;

// Shown to a device whose call was taken over by another device.
export const CONTINUED_ELSEWHERE_MESSAGE = "This call continued on another device.";

export const ROOM_ERROR_MESSAGES = {
  not_found: "This meeting link is invalid.",
  expired: "This meeting link has expired.",
  closed: "This meeting has ended.",
  full: "This meeting already has two participants.",
  invalid: "This meeting link is invalid.",
  server_error: "Something went wrong while checking this link. Please try again.",
};

export const NAME_STORAGE_KEY = "dvc-guest-name";

export const SESSION_TOKEN_KEY_PREFIX = "dvc-session-";

// First line of defense against a stuck Enter key / paste-loop flooding
// chat — the server has its own rate limit (see backend/utils/socketRateLimit.js),
// this just keeps the UI itself from firing faster than a human can type.
export const CHAT_SEND_COOLDOWN_MS = 300;

export const CONNECTION_STATS_INTERVAL_MS = 5000;

// direct-call-stats send cadence: every ~5s always, faster while an admin
// has the report page open (told via direct-monitoring-active) — never
// gated on a button, never shown to the participant. Independent of
// CONNECTION_STATS_INTERVAL_MS above, which drives getStats() itself (this
// reuses those cached readings rather than polling a second time).
export const DIRECT_CALL_STATS_DEFAULT_INTERVAL_MS = 5000;

export const DIRECT_CALL_STATS_WATCHED_INTERVAL_MS = 1500;
// direct-media-state: the server allows 5 per second per socket, so keep to 4.
export const MEDIA_STATE_MIN_GAP_MS = 250;

// "You are muted" reminder tuning — see the mutedReminderMeterRef doc
// comment for the local-only mic-level approach. Sustain is tracked as a
// decaying "credit" (below) rather than requiring literally every single
// animation-frame sample to clear the threshold: real speech (and, it turns
// out, Chromium's fake test audio device alike) has brief natural dips
// between syllables even while genuinely "talking", and a strict
// every-frame check made the reminder effectively unreachable.
export const MUTED_REMINDER_LEVEL_THRESHOLD = 0.15;

export const MUTED_REMINDER_SUSTAIN_MS = 1000;

export const MUTED_REMINDER_COOLDOWN_MS = 8000; // don't re-show immediately after one fades

export const MUTED_REMINDER_TOAST_MS = 3000;

// Tighter than MEDIA_ACQUIRE_TIMEOUT_MS: the user is actively watching the
// "Retrying..." button (retryInCallMedia / the pre-join preview), so a stuck
// permission prompt or busy device must hand control back well within ~10s
// rather than leaving the UI stuck for the full initial-join budget.
export const RETRY_MEDIA_TIMEOUT_MS = 10000;

// Reconnection tuning — mirrors VideoCall.jsx's ICE_RESTART_DELAY_MS /
// ICE_MAX_RECOVERY_ATTEMPTS / ICE_RECOVERY_COOLDOWN_MS / OFFER_ANSWER_TIMEOUT_MS
// constants, so a guest-link call self-heals from a dropped connection with
// the same resilience as an authenticated appointment call instead of only
// waiting on the peer to ask for (or perform) an ICE restart.
export const ICE_RESTART_DELAY_MS = 2500;

export const ICE_MAX_RECOVERY_ATTEMPTS = 4;

export const ICE_RECOVERY_COOLDOWN_MS = 30000;

// How long to wait for a video-answer after sending an offer before treating
// it as lost — without this, a dropped/never-arriving answer leaves the
// offer sender stuck in "have-local-offer" forever, since nothing else ever
// rolls back a self-initiated offer. See VideoCall.jsx's identical constant.
export const OFFER_ANSWER_TIMEOUT_MS = 8000;

// A stashed remote offer older than this is stale: the sender has long since
// rolled it back (its own OFFER_ANSWER_TIMEOUT_MS) and moved on, so answering
// it after a rebuild only produces an orphaned answer on their side. Mirrors
// VideoCall.jsx's PENDING_OFFER_MAX_AGE_MS.
export const PENDING_OFFER_MAX_AGE_MS = 15000;
// A stashed offer replayed only once our own RTCPeerConnection exists (it
// arrived while we were still waiting for the camera/mic, up to
// MEDIA_ACQUIRE_TIMEOUT_MS = 8 s) must leave the sender time to take our
// answer: the sender rolls its offer back at OFFER_ANSWER_TIMEOUT_MS (also 8 s).
// Answering it after that leaves the two sides with different descriptions
// and the connection fails (seen in e2e d4, on untouched uat as well). Older
// than this, drop it: the sender's rollback sends a fresh offer, and our own
// first offer goes out from a clean state.
export const REPLAY_OFFER_MAX_AGE_MS = OFFER_ANSWER_TIMEOUT_MS - 1500;

// How long a disconnected/failed connection state is given to self-heal
// (via the ICE-restart machinery above) before surfacing a manual "Retry"
// escape hatch to the user.
export const RECONNECT_STALL_MS = 12000;

// After this many reconnect-stall episodes in a row without a successful
// reconnect in between, stop implying "still working on it" and offer an
// explicit way to end the call instead of retrying silently forever.
export const MAX_RECONNECT_STALL_RETRIES = 3;

// How long the first WebRTC connection is given to reach "connected" before
// it's treated as stalled and the ICE-restart machinery is kicked. Without
// this, a first handshake that never completes but also never emits an
// explicit ICE "failed" (no TURN path, dropped SDP, offer glare, ICE stuck
// in "checking") leaves the call sitting on "Connecting…" forever with no
// recovery and no UI. Mirrors VideoCall.jsx's CONNECTION_FAIL_TIMEOUT_MS.
export const CONNECTION_FAIL_TIMEOUT_MS = 25000;

// How much grace a freshly-built pc gets before an unhealthy state is worth
// tearing it down over. Without this, a duplicate/rapid "peer joined" signal
// (e.g. a signaling-level reconnect firing twice) can tear down and rebuild
// a pc that's only milliseconds old and still simply negotiating — never
// giving any single attempt a real chance to connect. Mirrors VideoCall
// .jsx's identical REBUILD_GRACE_MS.
export const REBUILD_GRACE_MS = 3000;

// An orphaned answer (offerId mismatch, or arriving while not in
// "have-local-offer") is normal fallout from ordinary offer/answer glare in
// perfect negotiation — most resolve themselves via the collision/rollback
// logic already in handleOffer/handleAnswer. Only treat it as a sign of a
// genuinely broken session if the pc is *still* unhealthy this long after.
export const ORPHANED_ANSWER_RECHECK_MS = 4000;

// Inbound-media watchdog (requestPcRebuild's "stall" trigger): how often two
// zero-growth samples in a row (see startStatsCollection) must span before
// being treated as a real stall, how long a pc may sit in "new"/"connecting"
// after negotiation before that alone counts as stalled, and how long to
// stay quiet after any automatic rebuild before evaluating stats again (a
// freshly rebuilt pc needs real time to reconnect and start flowing media,
// and re-triggering off its own still-connecting state would be the exact
// rebuild-loop this cooldown exists to prevent).
export const MEDIA_STALL_NEVER_CONNECTED_MS = 10000;

export const MEDIA_STALL_COOLDOWN_MS = 25000;

// Rate limit on *automatic* rebuilds only — manual Retry (forceReconnect) is
// deliberately exempt, since a person tapping the button is explicit intent,
// not a runaway loop.
export const AUTO_REBUILD_MAX_COUNT = 3;

export const AUTO_REBUILD_WINDOW_MS = 60000;

export const KEEP_LIVE_CALL_ENABLED = flagEnabled(import.meta.env.VITE_RTC_KEEP_LIVE_CALL);

export const GLARE_FIX_ENABLED = glareFixEnabled(import.meta.env.VITE_RTC_GLARE_FIX);

export const PRECALL_CHECK_ENABLED = flagEnabled(import.meta.env.VITE_RTC_PRECALL_CHECK);

// Joining is held while a failed camera or microphone is shown, until the user
// picks how to go on. OFF unless VITE_RTC_PRECALL_BLOCK=1.
export const PRECALL_BLOCK_ENABLED = precallBlockEnabled(import.meta.env.VITE_RTC_PRECALL_BLOCK);
// In the call: a clear "Allow microphone and camera" banner when either is blocked,
// and the other side is told. OFF unless VITE_RTC_INCALL_PERMISSION_HELP=1.
export const INCALL_PERMISSION_HELP_ENABLED = permissionHelpEnabled(import.meta.env.VITE_RTC_INCALL_PERMISSION_HELP);
export const RETRY_REJOIN_ENABLED = retryRejoinEnabled(import.meta.env.VITE_RTC_RETRY_REJOIN);
export const MEDIA_HEALTH_ENABLED = mediaHealthEnabled(import.meta.env.VITE_RTC_MEDIA_HEALTH);
export const RESTART_NOTICE_ENABLED = restartNoticeEnabled(import.meta.env.VITE_RTC_RESTART_NOTICE);

export const ADAPTIVE_VIDEO_ENABLED = isAdaptiveVideoEnabled(import.meta.env.VITE_RTC_ADAPTIVE_VIDEO);
export const VIDEO_PAUSE_ENABLED = ADAPTIVE_VIDEO_ENABLED && isVideoPauseEnabled(import.meta.env.VITE_RTC_VIDEO_PAUSE);

// This page sets no sender limits of its own: the browser's defaults come back.
export const FULL_CAMERA_TUNING = {};

// Short-lived TURN credentials minted by the backend for this specific room
// (see GET /api/direct-video-room/:roomId/ice-servers) — the same approach
// the appointment VideoCall page uses, kept independent since guests here
// have no authenticated identity to gate that page's endpoint on. Falls back
// to STUN only if the fetch fails or is unreachable, as that page does, so a
// backend hiccup degrades rather than blocks the call.
// A momentary network blip on this one round trip shouldn't be able to
// permanently degrade the call to STUN-only — retry once with a short backoff
// before giving up, like VideoCall.jsx does. Only *request* failures are
// retried; a response that came back but doesn't validate is a persistent
// server-side config problem, so that's reported and falls straight through
// to the STUN-only fallback rather than being retried pointlessly.
export const ICE_FETCH_RETRY_DELAYS_MS = [1200];
