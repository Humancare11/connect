const { recordSecurityEvent } = require("../utils/securityMonitor");
const { readResetToken } = require("../utils/passwordResetToken");

const registrationStore = new Map();
const contactStore = new Map();
const loginStore = new Map();
const otpRequestStore = new Map();
const otpVerifyStore = new Map();
const passwordResetStore = new Map();
const emailChangeRequestStore = new Map();
const emailChangeVerifyStore = new Map();
const presignStore = new Map();
const uploadStore = new Map();
const directVideoRoomPublicStore = new Map();
const registerDraftStore = new Map();
const ticketCreateStore = new Map();
const doctorSignatureStore = new Map();
const whiteLabelSessionStore = new Map();
const whiteLabelRefreshStore = new Map();
const whiteLabelPublicStore = new Map();
const whiteLabelBookingStore = new Map();
const whiteLabelReadStore = new Map();
const whiteLabelFileLinkStore = new Map();
const wlCompanyLoginStore = new Map();
const wlCompanyLoginIpStore = new Map();
const wlCompanyForgotStore = new Map();
const wlCompanyForgotIpStore = new Map();
const wlCompanyTokenStore = new Map();
const wlCompanyReadStore = new Map();

function getEntry(store, key) {
  return store.get(key) || { count: 0, firstAttemptAt: Date.now() };
}

function pruneExpired(store, windowMs) {
  const cutoff = Date.now() - windowMs;
  for (const [key, entry] of store) {
    if (entry.firstAttemptAt < cutoff) store.delete(key);
  }
}

// Shared limiter engine: pruning, window/count bookkeeping, and the 429 +
// Retry-After + recordSecurityEvent response. keyFn derives the bucket key
// from the request (e.g. email or authenticated user id), falling back to IP.
function buildKeyedLimiter({ windowMs, max, message, store, keyFn, describeKey }) {
  const limiter = (req, res, next) => {
    pruneExpired(store, windowMs);

    const key = keyFn(req) || req.ip;

    const entry       = getEntry(store, key);
    const windowReset = Date.now() - entry.firstAttemptAt >= windowMs;

    if (windowReset) {
      store.set(key, { count: 1, firstAttemptAt: Date.now() });
      return next();
    }

    if (entry.count >= max) {
      const retryAfterSec = Math.ceil((entry.firstAttemptAt + windowMs - Date.now()) / 1000);
      const retryMin      = Math.ceil(retryAfterSec / 60);

      recordSecurityEvent(req, {
        type: "suspicious_activity",
        severity: "high",
        title: "Rate limit exceeded",
        resource: req.originalUrl,
        metadata: { key: describeKey ? describeKey(req, key) : key, limitMessage: message },
      });

      res.set("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        msg: message.replace("{min}", retryMin),
        message: message.replace("{min}", retryMin),
        retryAfterSeconds: retryAfterSec,
      });
    }

    entry.count += 1;
    store.set(key, entry);
    next();
  };
  // Forgets every count (tests that reuse one account).
  limiter.reset = () => store.clear();
  return limiter;
}

function buildEmailLimiter({ windowMs, max, message, store }) {
  return buildKeyedLimiter({
    windowMs, max, message, store,
    keyFn: (req) => {
      const rawEmail = req.body?.email;
      return (typeof rawEmail === "string" ? rawEmail : "").toLowerCase().trim();
    },
    describeKey: (req, key) => key || "(no email)",
  });
}

// Keyed by the authenticated user's id (set by verifyToken before this
// middleware runs), falling back to IP — unlike login/OTP flows, upload
// requests carry no email to key on.
function buildUserLimiter({ windowMs, max, message, store }) {
  return buildKeyedLimiter({
    windowMs, max, message, store,
    keyFn: (req) => (req.user?.id ? String(req.user.id) : ""),
    describeKey: (req, key) => `user:${key}`,
  });
}

// Doctor signature upload + preview. Both run image decoding/re-encoding (sharp) on every call, so they share one
// per-doctor bucket (preview + save together): 20 calls per 10 minutes is plenty for trying a few images.
const doctorSignatureLimiter = buildUserLimiter({
  store:    doctorSignatureStore,
  windowMs: 10 * 60 * 1000,
  max:      20,
  message:  "Too many signature uploads. Please wait {min} minutes and try again.",
});

// New support tickets, per doctor or patient: each one emails every admin. Runs after the ticket is checked,
// so a refused ticket is not counted. Replies to an open ticket are not limited here.
const ticketCreateLimiter = buildUserLimiter({
  store:    ticketCreateStore,
  windowMs: 60 * 60 * 1000,
  max:      5,
  message:  "You have raised too many tickets. Please wait {min} minutes, or reply to an existing ticket.",
});

// White label (partner customers opening the booking page). All three are per client address: the endpoints are
// reached before any account exists, and a partner's WebView users are spread over many addresses.
const byAddress = { keyFn: () => "", describeKey: (req, key) => `ip:${key}` };

const whiteLabelSessionLimiter = buildKeyedLimiter({
  ...byAddress,
  store:    whiteLabelSessionStore,
  windowMs: 5 * 60 * 1000,
  max:      30,
  message:  "Too many attempts. Please wait {min} minutes and try again.",
});

const whiteLabelRefreshLimiter = buildKeyedLimiter({
  ...byAddress,
  store:    whiteLabelRefreshStore,
  windowMs: 5 * 60 * 1000,
  max:      120,
  message:  "Too many requests. Please wait {min} minutes and try again.",
});


// White label company login. Sign-in and "forgot password" are limited per email AND per address; the one-time
// token endpoint per address; dashboard reads per signed-in company user.
const wlCompanyLoginLimiter = buildEmailLimiter({
  store: wlCompanyLoginStore, windowMs: 15 * 60 * 1000, max: 10,
  message: "Too many sign-in attempts. Please wait {min} minutes and try again.",
});
const wlCompanyLoginIpLimiter = buildKeyedLimiter({
  ...byAddress, store: wlCompanyLoginIpStore, windowMs: 15 * 60 * 1000, max: 30,
  message: "Too many sign-in attempts. Please wait {min} minutes and try again.",
});
const wlCompanyForgotLimiter = buildEmailLimiter({
  store: wlCompanyForgotStore, windowMs: 60 * 60 * 1000, max: 3,
  message: "Too many requests. Please wait {min} minutes and try again.",
});
const wlCompanyForgotIpLimiter = buildKeyedLimiter({
  ...byAddress, store: wlCompanyForgotIpStore, windowMs: 60 * 60 * 1000, max: 10,
  message: "Too many requests. Please wait {min} minutes and try again.",
});
const wlCompanyTokenLimiter = buildKeyedLimiter({
  ...byAddress, store: wlCompanyTokenStore, windowMs: 15 * 60 * 1000, max: 20,
  message: "Too many attempts. Please wait {min} minutes and try again.",
});
const wlCompanyReadLimiter = buildKeyedLimiter({
  store: wlCompanyReadStore, windowMs: 60 * 1000, max: 120,
  keyFn: (req) => (req.wlCompany?.user?._id ? String(req.wlCompany.user._id) : ""),
  describeKey: (req, key) => `wl-company-user:${key}`,
  message: "Too many requests. Please wait {min} minutes and try again.",
});

// White label booking requests, per signed-in patient: a real customer makes a few; this stops a script filling slots.
const whiteLabelBookingLimiter = buildUserLimiter({
  store:    whiteLabelBookingStore,
  windowMs: 60 * 60 * 1000,
  max:      10,
  message:  "Too many booking requests. Please wait {min} minutes and try again.",
});

// Every signed-in white label call, per patient: generous for a person, a ceiling for a script.
const whiteLabelReadLimiter = buildUserLimiter({
  store:    whiteLabelReadStore,
  windowMs: 60 * 1000,
  max:      300,
  message:  "Too many requests. Please wait a moment and try again.",
});

// Signed file links, per patient: each one is a short-lived URL to a stored file.
const whiteLabelFileLinkLimiter = buildUserLimiter({
  store:    whiteLabelFileLinkStore,
  windowMs: 60 * 1000,
  max:      30,
  message:  "Too many file requests. Please wait a moment and try again.",
});

const whiteLabelPublicLimiter = buildKeyedLimiter({
  ...byAddress,
  store:    whiteLabelPublicStore,
  windowMs: 60 * 1000,
  max:      120,
  message:  "Too many requests. Please wait a moment and try again.",
});

const registrationLimiter = buildEmailLimiter({
  store:    registrationStore,
  windowMs: 15 * 60 * 1000,
  max:      5,
  message:  "Too many registration attempts. Please wait {min} minutes and try again.",
});

const contactLimiter = buildEmailLimiter({
  store:    contactStore,
  windowMs: 15 * 60 * 1000,
  max:      5,
  message:  "Too many messages sent. Please wait {min} minutes and try again.",
});

// Applies to every login endpoint (user/doctor/admin/payment-admin/employee-admin).
// Keyed by the submitted email (falls back to IP only if no email was sent),
// same as the other limiters here — so a distributed brute-force attempt
// against one target account is caught regardless of how many source IPs
// it's spread across.
const loginLimiter = buildEmailLimiter({
  store:    loginStore,
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  "Too many login attempts. Please wait {min} minutes and try again.",
});

// Applies to every "send an OTP to this email" endpoint (register + forgot
// password, user + doctor). Without this, the endpoint can be used to
// email-bomb any address for free (each call triggers an SMTP send) — there
// is no password/secret involved yet, only an email address, so this limit
// is intentionally tighter than the login limiter.
const otpRequestLimiter = buildEmailLimiter({
  store:    otpRequestStore,
  windowMs: 15 * 60 * 1000,
  max:      5,
  message:  "Too many OTP requests. Please wait {min} minutes and try again.",
});

// Applies to every "verify this OTP" / "verify this OTP + create the
// account" endpoint. A 6-digit OTP has only 1,000,000 possible values and
// the underlying otpUtils.verifyOTPCode() has no per-record attempt
// counter, so this route-level limit is the only thing standing between an
// attacker and brute-forcing a live OTP within its TTL.
const otpVerifyLimiter = buildEmailLimiter({
  store:    otpVerifyStore,
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  "Too many OTP verification attempts. Please wait {min} minutes and try again.",
});

// Doctor email-change OTPs: keyed by the authenticated doctor (not the target
// email) so one account can't be used to email-bomb arbitrary addresses.
// "Set the new password" step. Counted per account for a genuine reset token (the token is verified first, so
// nobody can use up someone else's attempts), otherwise per IP.
const passwordResetLimiter = buildKeyedLimiter({
  store:    passwordResetStore,
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  "Too many password reset attempts. Please wait {min} minutes and try again.",
  keyFn:    (req) => {
    const id = readResetToken(req.body?.resetToken)?.id;
    return id ? `account:${id}` : "";
  },
});

const emailChangeRequestLimiter = buildUserLimiter({
  store:    emailChangeRequestStore,
  windowMs: 15 * 60 * 1000,
  max:      5,
  message:  "Too many email-change requests. Please wait {min} minutes and try again.",
});

const emailChangeVerifyLimiter = buildUserLimiter({
  store:    emailChangeVerifyStore,
  windowMs: 15 * 60 * 1000,
  max:      10,
  message:  "Too many verification attempts. Please wait {min} minutes and try again.",
});

// Presign requests are cheap metadata-only calls (S3 does the actual byte
// transfer) — a real enrollment/document session is a handful of files, so
// 30/15min covers legitimate use plus retries while still bounding abuse.
const presignLimiter = buildUserLimiter({
  store:    presignStore,
  windowMs: 15 * 60 * 1000,
  max:      30,
  message:  "Too many upload requests. Please wait {min} minutes and try again.",
});

// Direct uploads buffer the file and push it to S3 through this server, so
// they're more expensive per request than presign — kept on a tighter cap
// and a separate store so exhausting one doesn't block the other.
const uploadLimiter = buildUserLimiter({
  store:    uploadStore,
  windowMs: 15 * 60 * 1000,
  max:      20,
  message:  "Too many uploads. Please wait {min} minutes and try again.",
});

// Mail sent from the admin Email module (compose + reply). Per admin: a person
// answering clients stays far below this, but it bounds a runaway script or a
// stolen session, and protects the shared mailboxes' Gmail daily sending quota.
const emailSendStore = new Map();
const emailSendLimiter = buildUserLimiter({
  store:    emailSendStore,
  windowMs: 10 * 60 * 1000,
  max:      30,
  message:  "You are sending mail too quickly. Please wait {min} minutes and try again.",
});

// Email Marketing "Send test mail": each one is a real SES send, so keep it modest. Per admin.
const marketingTestStore = new Map();
const marketingTestLimiter = buildUserLimiter({
  store:    marketingTestStore,
  windowMs: 10 * 60 * 1000,
  max:      Number(process.env.MARKETING_TESTS_PER_10_MIN) > 0 ? Number(process.env.MARKETING_TESTS_PER_10_MIN) : 10,
  message:  "You are sending test mails too quickly. Please wait {min} minutes and try again.",
});

// Super Admin "Mail IDs": every connection check calls Google while impersonating
// a company address, so keep it modest. Per Super Admin.
const mailboxCheckStore = new Map();
const mailboxCheckLimiter = buildUserLimiter({
  store:    mailboxCheckStore,
  windowMs: 60 * 1000,
  max:      10,
  message:  "Too many mailbox checks. Please wait a minute and try again.",
});

// Live transcript: GET /api/speech-token. A call refreshes its token about every 9 minutes, so 20 per 10 minutes per
// signed-in person is far above real use (a few reconnects) and still bounds a script. Per user.
const speechTokenStore = new Map();
const speechTokenLimiter = buildUserLimiter({
  store:    speechTokenStore,
  windowMs: 10 * 60 * 1000,
  max:      20,
  message:  "Too many speech-token requests. Please wait {min} minutes and try again.",
});

// Live translation health line: POST /api/appointments/:id/translation-health (TRANSCRIPT_HEALTH_LOG on). The browser sends one a minute,
// plus one when the page is hidden or closed, never more than one per 20 s: 3 a minute per signed-in person. Its own store, so it never
// counts against the transcript, notice or speech-token limits. Per user.
const translationHealthStore = new Map();
const translationHealthLimiter = buildUserLimiter({
  store:    translationHealthStore,
  windowMs: 60 * 1000,
  max:      3,
  message:  "Too many requests. Please wait {min} minutes and try again.",
});

// Live transcript backfill: GET /api/appointments/:id/transcript/missed. Asked twice after each reconnect, so 12 a minute per person is far
// above real use. Its own store. Per user.
const transcriptBackfillStore = new Map();
const transcriptBackfillLimiter = buildUserLimiter({
  store:    transcriptBackfillStore,
  windowMs: 60 * 1000,
  max:      12,
  message:  "Too many requests. Please wait {min} minutes and try again.",
});

// Live transcript: POST /api/appointments/:id/transcript-notice. A person posts it once when the notice is shown, again only after a
// reload or reconnect, so 30 per 10 minutes per signed-in person is far above real use. Per user.
const transcriptNoticeStore = new Map();
const transcriptNoticeLimiter = buildUserLimiter({
  store:    transcriptNoticeStore,
  windowMs: 10 * 60 * 1000,
  max:      30,
  message:  "Too many requests. Please wait {min} minutes and try again.",
});

// Live transcript lines: POST /api/appointments/:id/transcript. A browser sends a small batch every few seconds while its owner talks
// (plus a final flush and retries), so 600 per 10 minutes per signed-in person is well above real use and still bounds a script. Per user.
const transcriptWriteStore = new Map();
const transcriptWriteLimiter = buildUserLimiter({
  store:    transcriptWriteStore,
  windowMs: 10 * 60 * 1000,
  max:      600,
  message:  "Too many transcript uploads. Please wait {min} minutes and try again.",
});

// Reading or deleting a transcript (GET / DELETE /api/appointments/:id/transcript): a person opens a transcript a few times, never
// hundreds. Every one of these is also written to the audit log. Per user.
const transcriptReadStore = new Map();
const transcriptReadLimiter = buildUserLimiter({
  store:    transcriptReadStore,
  windowMs: 10 * 60 * 1000,
  max:      120,
  message:  "Too many transcript requests. Please wait {min} minutes and try again.",
});

// Live transcript settings: GET /api/transcription/config. The call screen asks once when it opens, so 60 per 10 minutes per signed-in
// person is far above real use. Per user.
const transcriptionConfigStore = new Map();
const transcriptionConfigLimiter = buildUserLimiter({
  store:    transcriptionConfigStore,
  windowMs: 10 * 60 * 1000,
  max:      60,
  message:  "Too many requests. Please wait {min} minutes and try again.",
});

// The public Direct Video Room endpoints (GET /:roomId/status and
// /:roomId/ice-servers) carry no login or email, so they're keyed by
// IP + roomId — different rooms behind one office NAT don't share a bucket.
// A real participant hits each a handful of times per join (plus reconnect
// re-fetches); the cap is well above that but bounds someone scripting the
// /ice-servers endpoint, which mints short-lived TURN (HMAC) credentials on
// every call.
// Consultation recording uploads (services/consultationRecording). The doctor's browser sends one piece about every
// 10 seconds, plus retries after a network drop, so 60 a minute per device and call leaves plenty of room.
const consultationRecordingStore = new Map();
const consultationRecordingLimiter = buildKeyedLimiter({
  store:    consultationRecordingStore,
  windowMs: 60 * 1000,
  max:      60,
  message:  "Too many recording uploads. Please wait a moment and try again.",
  keyFn:    (req) => `${req.ip}:${req.params?.refId || ""}`,
  describeKey: (req, key) => `ip+call:${key}`,
});

const directVideoRoomPublicLimiter = buildKeyedLimiter({
  store:    directVideoRoomPublicStore,
  windowMs: 60 * 1000,
  max:      40,
  message:  "Too many requests for this meeting. Please wait a moment and try again.",
  keyFn:    (req) => `${req.ip}:${req.params?.roomId || ""}`,
  describeKey: (req, key) => `ip+room:${key}`,
});

// Public live draft of the patient register form (POST /api/auth/register-draft). Keyed by IP
// only (no login; the email changes while typing). A person filling the form sends roughly
// 5-20 saves; 120 per 15 minutes bounds a script. Saving is best-effort, so a client that hits
// the limit simply stops saving drafts for a while (the form itself is unaffected).
const registerDraftLimiter = buildKeyedLimiter({
  store:    registerDraftStore,
  windowMs: 15 * 60 * 1000,
  max:      120,
  message:  "Too many requests. Please wait {min} minutes and try again.",
  keyFn:    (req) => `ip:${req.ip}`,
  describeKey: (req, key) => key,
});

// Public Healthcare Discovery Search (POST /api/search). Keyed by IP only -
// the request carries no identity, and the search text is never part of the
// key or of the logged security event. The frontend debounces keystrokes, so
// a person typing stays far below this.
const searchStore = new Map();
const searchLimiter = buildKeyedLimiter({
  store:    searchStore,
  windowMs: 60 * 1000,
  max:      60,
  message:  "Too many search requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

// Live chat: public contact form and widget config. Per IP. The contact form is the gate to every chat, so it is
// limited tightly; the honeypot sits in front of the real work.
const liveChatContactStore = new Map();
const liveChatContactLimiter = buildKeyedLimiter({
  store:    liveChatContactStore,
  windowMs: 10 * 60 * 1000,
  max:      12,
  message:  "Too many attempts. Please wait {min} minutes and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});
// Patient file uploads: per IP (the per-visitor limit lives in the file service).
const liveChatUploadStore = new Map();
const liveChatUploadLimiter = buildKeyedLimiter({
  store:    liveChatUploadStore,
  windowMs: 10 * 60 * 1000,
  max:      30,
  message:  "Too many uploads. Please wait {min} minutes and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});
const liveChatConfigStore = new Map();
const liveChatConfigLimiter = buildKeyedLimiter({
  store:    liveChatConfigStore,
  windowMs: 60 * 1000,
  max:      60,
  message:  "Too many requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

// GET /api/livechat/files/:id/url: a thumbnail asks for one short link per picture (up to 10 files per chat), so it has
// its own, larger budget and never uses up the /config budget of the same IP.
const liveChatFileUrlStore = new Map();
const liveChatFileUrlLimiter = buildKeyedLimiter({
  store:    liveChatFileUrlStore,
  windowMs: 60 * 1000,
  max:      120,
  message:  "Too many requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

// POST /api/search/settle (search analytics). Its own store, so it never
// shares a budget with search itself. Keyed by IP only; the text is never part
// of the key or of the logged security event.
const searchSettleStore = new Map();
const searchSettleLimiter = buildKeyedLimiter({
  store:    searchSettleStore,
  windowMs: 60 * 1000,
  max:      30,
  message:  "Too many requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

// Admin Search Analytics read APIs (admin + superadmin). Keyed by the authenticated admin's id
// (falls back to IP), so it runs AFTER the auth guard. A dashboard page makes a
// handful of requests per view; 60/min is generous for a person and bounds a
// runaway script or a stolen session. Own store: never shared with other limiters.
const searchAnalyticsAdminStore = new Map();
const searchAnalyticsAdminLimiter = buildUserLimiter({
  store:    searchAnalyticsAdminStore,
  windowMs: 60 * 1000,
  max:      60,
  message:  "Too many requests. Please wait a moment and try again.",
});

// Public blog list/detail and the blog image proxy. Per-IP; the image limit is
// high because a list page loads up to ~10 images and pages are revisited.
const blogPublicStore = new Map();
const blogPublicLimiter = buildKeyedLimiter({
  store:    blogPublicStore,
  windowMs: 60 * 1000,
  max:      120,
  message:  "Too many requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

const blogImageStore = new Map();
const blogImageLimiter = buildKeyedLimiter({
  store:    blogImageStore,
  windowMs: 60 * 1000,
  max:      600,
  message:  "Too many requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

// Public careers application (POST /api/careers/apply). 
const careersStore = new Map();
const careersLimiter = buildKeyedLimiter({
  store:    careersStore,
  windowMs: 15 * 60 * 1000,
  max:      5,
  message:  "Too many applications submitted. Please wait {min} minutes and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

// Public app-version lookup (GET /api/app/version). The app calls it once per
// launch, so this is far above normal use. Per-IP.
const appVersionStore = new Map();
const appVersionLimiter = buildKeyedLimiter({
  store:    appVersionStore,
  windowMs: 60 * 1000,
  max:      60,
  message:  "Too many requests. Please wait a moment and try again.",
  keyFn:    () => "",
  describeKey: (req, key) => `ip:${key}`,
});

module.exports = {
  whiteLabelSessionLimiter,
  whiteLabelRefreshLimiter,
  whiteLabelPublicLimiter,
  whiteLabelBookingLimiter,
  whiteLabelReadLimiter,
  whiteLabelFileLinkLimiter,
  doctorSignatureLimiter,
  liveChatUploadLimiter,
  liveChatContactLimiter,
  liveChatConfigLimiter,
  liveChatFileUrlLimiter,
  appVersionLimiter,
  careersLimiter,
  blogPublicLimiter,
  blogImageLimiter,
  registrationLimiter,
  contactLimiter,
  loginLimiter,
  otpRequestLimiter,
  otpVerifyLimiter,
  passwordResetLimiter,
  ticketCreateLimiter,
  emailChangeRequestLimiter,
  emailChangeVerifyLimiter,
  presignLimiter,
  uploadLimiter,
  directVideoRoomPublicLimiter,
  consultationRecordingLimiter,
  registerDraftLimiter,
  searchLimiter,
  searchSettleLimiter,
  searchAnalyticsAdminLimiter,
  emailSendLimiter,
  marketingTestLimiter,
  mailboxCheckLimiter,
  speechTokenLimiter,
  translationHealthLimiter,
  transcriptBackfillLimiter,
  transcriptNoticeLimiter,
  transcriptWriteLimiter,
  transcriptReadLimiter,
  transcriptionConfigLimiter,
  wlCompanyLoginLimiter,
  wlCompanyLoginIpLimiter,
  wlCompanyForgotLimiter,
  wlCompanyForgotIpLimiter,
  wlCompanyTokenLimiter,
  wlCompanyReadLimiter,
};
