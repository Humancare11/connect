// ── Load the correct .env file based on NODE_ENV ──
// "npm run start:prod" sets NODE_ENV=production before this runs,
// so we load .env.production; dev/nodemon falls back to .env.
const path = require("path");
require("dotenv").config({
  path: path.resolve(
    __dirname,
    process.env.NODE_ENV === "production"
      ? ".env.production"
      : process.env.NODE_ENV === "uat"
        ? ".env.uat"
        : ".env"
  ),
});

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const http = require("http");
const { Server } = require("socket.io");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomInt, randomUUID, randomBytes } = require("crypto");
const User = require("./models/User");
const Appointment = require("./models/Appointment");
const CategoryConsultation = require("./models/CategoryConsultation");
const Doctor = require("./models/Doctor");
const Session = require("./models/Session");
const RevokedToken = require("./models/RevokedToken");
const ChatMessage = require("./models/ChatMessage");
const EmployeeTask = require("./models/EmployeeTask");
const DirectVideoRoom = require("./models/DirectVideoRoom");
const DirectRoomEvent = require("./models/DirectRoomEvent");
const DirectCallAlert = require("./models/DirectCallAlert");
const { createAlertEngine } = require("./utils/directCallAlerts");
const { sendEmail } = require("./utils/sendEmail");
const { resolveMaskedIp, getSocketClientIp, ipLoggingEnabled } = require("./utils/maskIp");
const { callReportV3Enabled, vpnHint } = require("./utils/callReportV3");
const { lookupNetwork, countryIsoFromName } = require("./utils/ipNetwork");
const { decryptPin, generatePin, encryptPin } = require("./utils/directPinCrypto");
const { signSessionToken, verifySessionToken } = require("./utils/directSessionToken");
const { isBlocked: isPinAttemptBlocked, recordWrongAttempt: recordWrongPinAttempt } = require("./utils/directPinAttemptLimiter");
const { describeCallClient } = require("./utils/callClientInfo");
const { verifyToken, verifyAdminToken, adminOnly } = require("./middleware/verifyToken");
const { recordActivity } = require("./utils/activityLogger");
const { findUploadInS3, streamUploadFromS3, keyFromStoredValue } = require("./utils/uploadStorage");
const { warnIfGoogleNotConfigured } = require("./utils/googleToken");
const { ensureBucketCors } = require("./config/s3");
const { encryptChatText, decryptChatText } = require("./utils/chatCrypto");
const { recordSecurityEvent } = require("./utils/securityMonitor");
const { makeSocketLimiter } = require("./utils/socketRateLimit");
const { normalizeDenyReason } = require("./utils/roomDenyReason");
const { createGraceTimerRegistry } = require("./utils/graceTimers");
const { createGracefulShutdown, registerShutdownSignals, isServerShutdownDisconnect } = require("./utils/gracefulShutdown");
const { errorLogArgs } = require("./utils/errorLog");
const { installSocketErrorGuard } = require("./utils/socketErrorGuard");
const { installSocketInputGuard } = require("./utils/socketInputGuard");
const { rejectOperatorInput } = require("./middleware/rejectOperatorInput");
const { asObjectIdString, asRoomToken } = require("./utils/inputGuards");
const { createPresenceDownTracker } = require("./utils/presenceDown");
const CallReport = require("./models/CallReport");
const { createCallReportRecorder } = require("./utils/callReportRecorder");
const { appClientMemory } = require("./utils/appClientMemory");
const { sanitizeCapabilities } = require("./utils/clientCapabilities");
const { sanitizeTurnHost } = require("./utils/turnHost");
const { turnProviderWarning } = require("./utils/cloudflareTurn");
const { sanitizePrecheck } = require("./utils/precallChecks");
const { sanitizeMediaHealth } = require("./utils/mediaHealth");
const { createGateWatch } = require("./utils/gateWatch");
const { createPeerResumeTracker, firstJoinFixEnabled } = require("./utils/directPeerResume");
const { resolveBindHost } = require("./utils/bindHost");
const { RELAY_PROTOCOLS, ICE_TYPES } = require("./utils/callStatsAggregator");
const { describeJoinClient, describeClientLabel, observeUserAgent } = require("./utils/clientDescriptor");
const { parseTrustProxy } = require("./utils/clientIp");
const { initGeoIp } = require("./utils/geoIp");
const { scheduleRetentionCleanup } = require("./jobs/retentionJobs");
const { scheduleSearchAnalyticsRollup } = require("./jobs/searchAnalyticsJobs");
const { scheduleInvoiceReconciliation } = require("./jobs/invoiceReconciliationJob");
const { schedulePendingReports } = require("./jobs/pendingReportsJob");
const { scheduleConsultationRecordingJob } = require("./jobs/consultationRecordingJob");
const { scheduleEmailSync } = require("./jobs/emailSyncJob");
const { scheduleWhiteLabelWebhooks } = require("./jobs/whiteLabelWebhookJob");
const { startMarketingWorker } = require("./services/marketing/worker");
const { backgroundJobsEnabled, disabledMessage } = require("./utils/backgroundJobs");
const { mountLiveChat, seedLiveChatDefaults } = require("./services/liveChat");
const { ensureDefaults: ensureRetentionDefaults } = require("./controllers/retentionController");
const { seedCategoryPricing } = require("./models/CategoryPricing");
const {
  backfillCategoryPricingSlugs,
  normalizeCategoryPricingCurrency,
} = require("./utils/categoryPricing");
// const Anthropic = require("@anthropic-ai/sdk");
// const Groq = require("groq-sdk");

const app = express();


// const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
// const client = new Groq({ apiKey: process.env.GROQ_API_KEY });


// Trust the reverse proxy chain (Nginx, Apache, Cloudflare, a load balancer).
// Without this, req.protocol returns "http" even behind HTTPS termination and
// req.ip is the proxy's address instead of the client's. Defaults to 1 hop;
// set TRUST_PROXY to match the real chain (e.g. 2 for load balancer + nginx).
app.set("trust proxy", parseTrustProxy(process.env.TRUST_PROXY));

// Public tracking image for mail sent from the dashboard (no login, no CORS).
// Mounted before helmet/CORS/cookies on purpose: it sets its own headers and
// must answer every request identically. Inert unless open tracking is switched on.
app.use("/api/e", require("./routes/publicTracking"));
app.use("/api/l", require("./routes/publicLinks"));
// Email Marketing signature image (hosted copy). Not tracking: it never records an open or a click.
app.use("/api/m/sig", require("./routes/publicMarketingSignature"));
// Email Marketing click codes: /go/<code> (short redirect to another site) and POST /api/r/<code> (the website reports ?r=<code>).
app.use("/go", require("./routes/publicClickCodes").go);
app.use("/api/r", require("./routes/publicClickCodes").report);
app.use("/api/d", require("./routes/publicDownloads"));
// Email Marketing, public parts (no login, no CORS, same reasoning as the tracking routes above): the unsubscribe
// page / one-click endpoint, and the Amazon SNS endpoint for SES bounces and complaints (SNS posts plain text).
// Both keep working for mail that is already out, whatever MARKETING_ENABLED says.
app.use("/api/u", require("./routes/publicUnsubscribe"));
app.post("/api/ses/events", express.text({ type: "*/*", limit: "256kb" }), require("./routes/publicSesEvents").handler);

// Creates a default account if it doesn't already exist. In development
// this uses a fixed, well-known password for local convenience. Outside
// development a random password is generated and printed to the server
// log once — a fresh/reset database must never end up with a hardcoded,
// publicly-documented admin login.
async function seedDefaultAccount({ email, name, role, devPassword, isDev }) {
  const existing = await User.findOne({ email });
  if (existing) return;

  const password = isDev ? devPassword : randomBytes(18).toString("base64url");
  const hashed = await bcrypt.hash(password, 10);

  await User.create({ name, email, password: hashed, role });

  if (!isDev) {
    console.warn(
      `[startup] No "${role}" account existed — created ${email} with a generated password (shown once, not recoverable): ${password}`
    );
    console.warn(`[startup] Log in and change this password immediately.`);
  }
}

// DB connect + auto-seed admin
const startServer = async () => {
  await connectDB();

  const isDev = process.env.NODE_ENV === "development";

  await seedDefaultAccount({
    email: "admin@gmail.com",
    name: "Admin",
    role: "admin",
    devPassword: "admin123",
    isDev,
  });

  await seedDefaultAccount({
    email: "superadmin@humancare.com",
    name: "Super Admin",
    role: "superadmin",
    devPassword: "superadmin123",
    isDev,
  });

  // Backfill 5-digit doctorId for any doctor that doesn't have one yet
  const doctorsWithoutId = await Doctor.find({
    $or: [{ doctorId: { $exists: false } }, { doctorId: null }],
  });
  for (const doc of doctorsWithoutId) {
    let newId;
    let taken = true;
    while (taken) {
      newId = randomInt(10000, 100000);
      taken = await Doctor.exists({ doctorId: newId });
    }
    await Doctor.findByIdAndUpdate(doc._id, { doctorId: newId });
  }

  await seedCategoryPricing();
  await backfillCategoryPricingSlugs();
  await normalizeCategoryPricingCurrency();
  await ensureRetentionDefaults();
  // The timers below run on every server unless BACKGROUND_JOBS_ENABLED=false (a second server on the same database, such as a test
  // server, sets it so two servers do not run the same cleanups and syncs). See utils/backgroundJobs.js.
  if (backgroundJobsEnabled()) {
    scheduleRetentionCleanup();
    scheduleSearchAnalyticsRollup(); // no-op unless search analytics is enabled; never throws or blocks startup
    scheduleInvoiceReconciliation();
    schedulePendingReports();
    scheduleConsultationRecordingJob();
    scheduleEmailSync();
    scheduleWhiteLabelWebhooks();
    startMarketingWorker(); // no-op unless MARKETING_ENABLED=true
  } else {
    console.log(disabledMessage());
  }
  await seedLiveChatDefaults().catch((err) => console.error("[livechat] seed failed:", err.message));

  await ensureBucketCors(allowedOrigins);

  // Optional: loads the DB-IP City Lite DB used to pre-fill a new user's location.
  // Non-blocking and non-fatal — signup works without it.
  initGeoIp().catch(() => {});
};

const { buildAllowedOrigins, normalizeOrigin } = require("./utils/allowedOrigins");

// Allowed Origins (localhost entries are removed in production, see utils/allowedOrigins.js)
const allowedOrigins = buildAllowedOrigins();

function isLocalDevOrigin(origin) {
  try {
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

// Flutter web's dev server (flutter run -d chrome) binds a fresh random
// port every session, so it can never be tracked by a fixed allow-list
// entry the way the React app's stable Vite port (5173) can. Only relax
// this outside production — the UAT backend is shared by every
// developer's local web build, but the real deployed sites must keep the
// strict explicit allow-list.
function isOriginAllowed(origin) {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (allowedOrigins.indexOf(normalized) !== -1) return true;
  return process.env.NODE_ENV !== "production" && isLocalDevOrigin(normalized);
}

// A missing JWT_SECRET must never silently degrade into a hardcoded/weak
// fallback — every access/refresh token in this app (verifyToken.js,
// server.js's socket auth) is signed and verified with this single secret,
// so an absent or guessable value means anyone can forge an admin token.
// Same fail-fast requirement as the TURN vars below, for the same reason:
// this failure mode is otherwise invisible until it's actively exploited.
const MIN_JWT_SECRET_LENGTH = 32;
const WEAK_JWT_SECRETS = new Set([
  "secret",
  "password",
  "123456",
  "jwt_secret",
  "fallback_secret_not_secure",
  "default",
  "test",
  "changeme",
]);

function validateRuntimeConfig() {
  const required = ["JWT_SECRET", "MONGO_URI"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`[config] FATAL: Missing required environment variable(s): ${missing.join(", ")}`);
    process.exit(1);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    console.error(
      `[config] FATAL: JWT_SECRET is too short (${jwtSecret.length} chars, minimum ${MIN_JWT_SECRET_LENGTH}). ` +
        "Generate one with: openssl rand -base64 64"
    );
    process.exit(1);
  }
  if (WEAK_JWT_SECRETS.has(jwtSecret.toLowerCase())) {
    console.error("[config] FATAL: JWT_SECRET is a well-known weak/default value. Generate a strong secret with: openssl rand -base64 64");
    process.exit(1);
  }

  // PHI encryption key: warns when it is missing (JWT fallback), refuses only when PHI_KEY_REQUIRED=true. See utils/phiKeyCheck.js.
  if (!require("./utils/phiKeyCheck").runPhiKeyCheck()) process.exit(1);

  // Not fatal: everything except Google sign-in works without it.
  warnIfGoogleNotConfigured();

  // The white label company login signs with its own key. Production refuses to start without it.
  try {
    require("./services/whiteLabelCompany/config").assertCompanyLoginConfigured();
  } catch (err) {
    console.error(`[config] FATAL: ${err.message}. Generate one with: openssl rand -base64 64`);
    process.exit(1);
  }

  // TURN is required (not just STUN) because STUN alone cannot relay media
  // for peers behind symmetric/restrictive NAT — see backend/routes/rtc.js
  // and backend/utils/turnCredentials.js for how these are consumed. Unlike
  // JWT_SECRET/MONGO_URI above, missing TURN config doesn't crash on its own
  // request path (it silently degrades to STUN-only ICE servers, logged once
  // as a console.warn deep in routes/rtc.js), so a misconfiguration here
  // would otherwise stay invisible until a real user's call fails on a
  // restrictive network. Fail fast at boot instead.
  const requiredTurn = ["RTC_TURN_URLS", "TURN_STATIC_AUTH_SECRET"];
  const missingTurn = requiredTurn.filter((key) => !process.env[key]);
  if (missingTurn.length) {
    console.error(
      `[config] Missing required TURN environment variable(s): ${missingTurn.join(", ")}. ` +
        "The primary TURN region needs both RTC_TURN_URLS (relay URL(s), comma-separated) and " +
        "TURN_STATIC_AUTH_SECRET (must match the coturn server's static-auth-secret) to mint " +
        "working ICE credentials. Set them in the environment (see backend/.env) before starting."
    );
    process.exit(1);
  }

  // The optional 2nd TURN region (see backend/.env.production) is only
  // useful if both of its vars are set together — one without the other is
  // almost certainly a partial/forgotten config rather than an intentional
  // single-var setup, so warn (not fail) to surface it without blocking boot.
  const turnRegion2Urls = Boolean(process.env.RTC_TURN_URLS_2);
  const turnRegion2Secret = Boolean(process.env.TURN_STATIC_AUTH_SECRET_2);
  if (turnRegion2Urls !== turnRegion2Secret) {
    console.warn(
      "[config] RTC_TURN_URLS_2 and TURN_STATIC_AUTH_SECRET_2 must both be set to enable the " +
        "secondary TURN region; only one is set, so it will be ignored."
    );
  }

  // Cloudflare TURN is optional extra relay capacity: a bad setting only warns.
  const providerWarning = turnProviderWarning();
  if (providerWarning) console.warn(`[config] ${providerWarning}`);

  if (process.env.NODE_ENV === "uat" && !process.env.HTTPS) {
    console.warn("[config] UAT should set HTTPS=true so auth cookies use SameSite=None; Secure.");
  }

  if (!process.env.FRONTEND_URL && !process.env.CORS_ALLOWED_ORIGINS) {
    console.warn("[config] FRONTEND_URL/CORS_ALLOWED_ORIGINS not set; using built-in origin fallbacks only.");
  }

  console.info("[config] Runtime", {
    nodeEnv: process.env.NODE_ENV || "development",
    https: process.env.HTTPS || "false",
    allowedOrigins,
  });
}

const awsS3Region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "us-east-1";
const s3AssetSources = [
  process.env.AWS_S3_PUBLIC_BASE_URL,
  process.env.S3_PUBLIC_BASE_URL,
  process.env.AWS_S3_BUCKET
    ? `https://${process.env.AWS_S3_BUCKET}.s3.${awsS3Region}.amazonaws.com`
    : null,
  "https://*.s3.amazonaws.com",
].filter(Boolean);

app.use(
  helmet({
    frameguard: { action: "deny" },
    noSniff: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    // contentSecurityPolicy: {
    //   useDefaults: true,
    //   directives: {
    //     defaultSrc: ["'self'"],
    //     baseUri: ["'self'"],
    //     frameAncestors: ["'none'"],
    //     objectSrc: ["'none'"],
    //     imgSrc: ["'self'", "data:", "blob:", ...s3AssetSources],
    //     connectSrc: ["'self'", ...allowedOrigins, ...s3AssetSources],
    //     scriptSrc: ["'self'"],
    //     styleSrc: ["'self'", "'unsafe-inline'"],
    //     upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null,
    //   },
    // },
  })
);

app.use((req, res, next) => {
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()");
  next();
});

// The API serves no indexable content; keep every response out of search results.
app.use((req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  next();
});

// CORS Config
const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },

  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  // X-Direct-Session: the PIN direct call's doctor seat token, sent with consultation recording uploads.
  allowedHeaders: ["Content-Type", "Authorization", "X-Auth-Role", "X-Client", "X-Direct-Session"],
};

app.use(cors(corsOptions));
// Razorpay signs the RAW body, so its webhook gets the bytes untouched (before express.json parses and discards them).
app.post("/api/razorpay/webhook", express.raw({ type: "*/*", limit: "1mb" }), require("./routes/razorpay").webhookHandler);
// Email Marketing carries whole HTML designs and CSV lists, so its API accepts bigger bodies than the 100 KB default.
// Parsed here first; the general parser below skips a body that is already parsed.
app.use("/api/admin/email-marketing", express.json({ limit: "3mb" }));
app.use(express.json());
// Refuses MongoDB operator keys ("$ne", "$gt", ...) and object/array values in id fields before any route sees them (utils/inputGuards.js).
app.use(rejectOperatorInput);
app.use(require("cookie-parser")());
// White label sessions may not reach the account and payment endpoints of the normal app (see the file for the list).
app.use("/api", require("./middleware/blockWhiteLabelSessions").blockWhiteLabelSessions);

// Every response carries an X-Request-Id so a user-reported error (or a
// support ticket quoting the header) can be traced back to the matching
// server-side log line. Requests over 1s are also logged here so slow
// endpoints surface without needing a full APM setup.
app.use((req, res, next) => {
  req.id = randomUUID();
  res.setHeader("X-Request-Id", req.id);
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (duration > 1000) {
      console.warn(
        `[perf] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms (${req.id})`
      );
    }
  });
  next();
});

// API responses (session data, PHI, tokens) must never be cached by browsers,
// proxies, or CDNs — a shared/back-forward cache serving a previous user's
// response to the next visitor on a shared machine is a real PHI leak path in
// a healthcare app. Static assets aren't under /api and are unaffected.
app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

const contactRoutes = require("./routes/contact");
app.use("/api/contact", contactRoutes);
app.use("/api/careers", require("./routes/careers"));

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function uploadAccessPath(value) {
  const key = keyFromStoredValue(value);
  if (!key) return null;
  return `/api/uploads/${key.split("/").map(encodeURIComponent).join("/")}`;
}

async function requestIdentities(req) {
  const identities = [];
  const seen = new Set();
  const add = async (identity) => {
    if (!identity?.id || !identity?.role) return;
    if (identity.sid) {
      const session = await Session.findById(identity.sid).select("userId role revokedAt").lean();
      if (!session || session.revokedAt) return;
      if (session.userId !== String(identity.id) || session.role !== identity.role) return;
    }
    const key = `${identity.role}:${identity.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    identities.push(identity);
  };

  await add(req.user);

  for (const cookieName of ["userToken", "doctorToken", "adminToken"]) {
    const token = req.cookies?.[cookieName];
    if (!token) continue;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.type !== "refresh") await add(decoded);
    } catch {
      // Ignore stale cookies.
    }
  }

  return identities;
}

async function canAccessUpload(req, filename) {
  const identities = await requestIdentities(req);

  const superadmin = identities.find((identity) => identity.role === "superadmin");
  if (superadmin) return { allowed: true, reason: "superadmin", identity: superadmin };

  const admin = identities.find((identity) => ["admin", "paymentadmin"].includes(identity.role));
  if (admin) return { allowed: true, reason: "admin", identity: admin };

  const upload = await findUploadInS3(filename);
  if (upload?.metadata?.uploadedBy) {
    const uploader = identities.find((identity) => String(identity.id) === String(upload.metadata.uploadedBy));
    if (uploader) return { allowed: true, reason: "uploader", identity: uploader };
  }

  const fileUrlPattern = new RegExp(`(?:^|/)${escapeRegExp(filename)}$`);

  const employeeAdminIdentity = identities.find((identity) => identity.role === "employeeadmin");
  if (employeeAdminIdentity) {
    const employeeTask = await EmployeeTask.findOne({
      $or: [
        { "attachments.key": filename },
        { "attachments.url": fileUrlPattern },
        { "subtasks.attachments.key": filename },
        { "subtasks.attachments.url": fileUrlPattern },
      ],
    })
      .select("assignedTo createdBy")
      .lean();

    if (employeeTask) {
      const identityId = String(employeeAdminIdentity.id);
      const allowed =
        String(employeeTask.assignedTo) === identityId || String(employeeTask.createdBy) === identityId;
      return {
        allowed,
        reason: allowed ? "employee_task" : "not_assigned",
        identity: employeeAdminIdentity,
      };
    }
  }
  const appointment = await Appointment.findOne({
    $or: [
      { "medicalReports.url": fileUrlPattern },
      { "medicalReports.key": fileUrlPattern },
    ],
  })
    .select("patientId doctorId medicalReports")
    .lean();

  let accessAppointment = appointment;
  if (!accessAppointment) {
    const chatMessage = await ChatMessage.findOne({ fileUrl: fileUrlPattern })
      .select("appointmentId fileUrl")
      .lean();
    if (chatMessage?.appointmentId) {
      accessAppointment = await Appointment.findById(chatMessage.appointmentId)
        .select("patientId doctorId")
        .lean();
    }
  }

  // Files attached to the removed Medical Q&A stay in storage. Admins, and the
  // person who uploaded a file, can still open it (checked above); nobody else
  // is granted access through a question any more.

  if (!accessAppointment) return { allowed: false, reason: "unassigned" };

  const matched = identities.find((identity) => {
    const identityId = String(identity.id);
    return (
      (identity.role === "user" && String(accessAppointment.patientId) === identityId) ||
      (identity.role === "doctor" && String(accessAppointment.doctorId) === identityId)
    );
  });

  return {
    allowed: Boolean(matched),
    reason: matched?.role === "user" ? "patient" : matched?.role === "doctor" ? "doctor" : "not_assigned",
    identity: matched,
    appointmentId: accessAppointment._id,
    patientId: accessAppointment.patientId,
  };
}

async function serveProtectedUpload(req, res, next) {
  // Extract the full key/path for the requested upload. Support both
  // single-segment param routes and multi-segment keys embedded in the URL.
  const maybeParam = req.params && req.params.filename;
  const fromPath = String(req.path || "").replace(/^\/api\/uploads\//, "");
  const key = decodeURIComponent((maybeParam || fromPath || "").replace(/^\/+|\/+$/g, ""));

  if (!key) {
    await recordActivity(req, {
      action: "MEDICAL_FILE_ACCESS_DENIED",
      resource: "MedicalFile",
      resourceId: null,
      success: false,
      details: { reason: "invalid_key" },
    });
    return res.status(400).json({ msg: "Invalid upload key." });
  }

  try {
    const access = await canAccessUpload(req, key);
    await recordActivity(req, {
      action: access.allowed ? "MEDICAL_FILE_ACCESS" : "MEDICAL_FILE_ACCESS_DENIED",
      resource: "MedicalFile",
      resourceId: key,
      patientId: access.patientId || null,
      success: access.allowed,
      userId: access.identity?.id || req.user?.id,
      userEmail: access.identity?.email || req.user?.email || "",
      userRole: access.identity?.role || req.user?.role || "anonymous",
      details: {
        appointmentId: access.appointmentId || null,
        reason: access.reason,
      },
    });

    if (!access.allowed) {
      return res.status(403).json({ msg: "Access denied." });
    }

    const hour = new Date().getHours();
    if (hour < 6 || hour >= 22) {
      await recordSecurityEvent(req, {
        type: "phi_after_hours",
        severity: "medium",
        title: "Medical file accessed outside normal hours",
        resource: "MedicalFile",
        resourceId: key,
        userId: access.identity?.id || req.user?.id,
        userRole: access.identity?.role || req.user?.role,
        metadata: { appointmentId: access.appointmentId || null, hour },
      });
    }

    const streamed = await streamUploadFromS3(key, res);
    if (streamed) return;
  } catch (err) {
    console.error("S3 upload read error:", err);
    if (!res.headersSent) {
      return res.status(500).json({ msg: "Could not read uploaded file from shared storage." });
    }
    return;
  }

  return next();
}

app.get(/^\/uploads\/.+$/, (_req, res) => {
  res.status(404).json({ msg: "Direct upload URLs are disabled. Use the authenticated API path." });
});
app.get(/^\/api\/uploads\/.+$/, verifyToken, serveProtectedUpload);

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/superadmin", require("./routes/superadmin"));
app.use("/api/employee-admin", require("./routes/employeeAdmin"));
app.use("/api/partner", require("./routes/partner"));
app.use("/api/white-label", require("./routes/whiteLabel"));
app.use("/api/superadmin/white-label", require("./routes/superadminWhiteLabel"));
app.use("/api/white-label-company", require("./routes/whiteLabelCompany"));
app.use("/api/admin/bookings", require("./routes/adminBookings"));
app.use("/api/admin/entries", require("./routes/adminEntries"));
app.use("/api/admin/country-changes", require("./routes/adminCountryChanges"));
app.use("/api/admin/partner-cases",require("./routes/adminPartnerCases"));
app.use("/api/admin/notifications", require("./routes/adminNotifications"));
// Registered first: signatures are private to each admin and have their own guard.
// UAT-only timing of the Email module (off unless EMAIL_TIMING_LOG=true; refused in production).
app.use("/api/admin/email", require("./services/email/timingLog").emailTimingMiddleware());
app.use("/api/admin/email/signatures", require("./routes/adminEmailSignatures"));
app.use("/api/admin/email", require("./routes/adminEmail"));
app.use("/api/superadmin/email/mailboxes", require("./routes/superadminMailboxes"));
app.use("/api/superadmin/email/settings", require("./routes/superadminEmailSettings"));
// Email Marketing (a separate page; sends through Amazon SES only). Off unless MARKETING_ENABLED=true.
app.use("/api/admin/email-marketing", require("./routes/adminEmailMarketing"));
app.use("/api/superadmin/email-marketing", require("./routes/superadminEmailMarketing"));
// Registered first: the doctor's Visit Note signature has its own guard and multipart parser.
app.use("/api/doctor/signature", require("./routes/doctorSignature"));
app.use("/api/doctor", require("./routes/doctorAuth"));
// Live transcript routes of one appointment (feature flag TRANSCRIPTION_ENABLED, default off). Mounted before the general appointments
// router; it only answers its own sub-paths and passes everything else on.
app.use("/api/appointments/:id", require("./routes/appointmentTranscript"));
// An admin erases ONE patient's saved transcripts on the patient's request (reason required, audited). Admin / superadmin only.
app.use("/api/admin/patient-transcripts", require("./routes/adminPatientTranscripts"));
// What the call screen needs to know about the live transcript feature (flag on/off, notice or consent mode). Signed-in users only.
app.use("/api/transcription/config", require("./routes/transcriptionConfig"));
app.use("/api/appointments", require("./routes/appointments"));
app.use("/api/call-reports", require("./routes/callReports"));
app.use("/api/consultation-recordings", require("./routes/consultationRecordings"));
app.use("/api/upload", require("./routes/upload"));
app.use("/api/tickets", require("./routes/tickets"));
app.use("/api/medical", require("./routes/medical"));
app.use("/api/notes", require("./routes/consultationNotes"));
app.use("/api/consultation-reports", require("./routes/consultationReports"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/admin/manual-invoices", require("./routes/manualInvoices"));
app.use("/api/admin/gop", require("./routes/gop"));
app.use("/api/admin/medical-reports", require("./routes/adminMedicalReports"));
app.use("/api/paypal", require("./routes/paypal"));
app.use("/api/razorpay", require("./routes/razorpay"));
app.use("/api/pricing", require("./routes/pricing"));
app.use("/api/geo", require("./routes/geo"));
app.use("/api/services", require("./routes/services"));
app.use("/api/superadmin/healthcare", require("./routes/healthcareManagement"));
app.use("/api/superadmin/blogs", require("./routes/superadminBlogs"));
app.use("/api/admin/search-analytics", require("./routes/adminSearchAnalytics"));
app.use("/api/blogs", require("./routes/blogs"));
app.use("/api/appointment-tree", require("./routes/appointmentTree"));
app.use("/api/retention-policies", require("./routes/retention"));
app.use("/api/locations", require("./routes/locations"));
app.use("/api/app", require("./routes/appVersion"));
app.use(
  "/api/category-consultation",
  require("./routes/categoryConsultation")
);
app.use("/api/direct-video-room", require("./routes/directVideoRoom"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/rtc", require("./routes/rtc"));
// Live transcript / translation (feature flag TRANSCRIPTION_ENABLED, default off: this answers 404 while it is off).
app.use("/api/speech-token", require("./routes/speechToken"));
const searchRouter = require("./routes/search");
app.use("/api/search", searchRouter);
app.use("/api/search", searchRouter.handleSearchErrors);
const { decideAppointmentAccess, deniedMessage } = require("./utils/appointmentRoomAccess");
const { LEFT_REASONS, withAppointmentId, rebuildAfterRecovery, leaveAppointmentRoom, leaveOtherAppointmentRooms } = require("./utils/appointmentRoomState");

// Health Check
app.get("/api/health", (req, res) => {
  res.send("API Running...");
});

// Active users
const onlineUsers = new Map();

// Track which appointment room each socket is in
const socketRooms = new Map(); // socketId -> appointmentId
// socketId -> { peerRebuild: boolean }: what each participant's client says it
// supports, announced in its join-appointment-room payload and relayed to the
// other participant in "peer-joined" (as `peerCapabilities`). A client that
// sends nothing is an older build and is recorded as supporting nothing. Kept
// in memory only (like socketRooms); cleared on disconnect.
const socketCapabilities = new Map();

// Appointments just cancelled/completed, so every per-event signaling/chat
// check (isSocketInAppointmentRoom) fails closed immediately, independent of
// whether evictAllFromAppointmentRoom's own room-membership loop reaches
// every socket. Self-expiring — a terminated appointment is never legitimately
// re-signaled, so entries don't need to live past the eviction race window.
const terminatedAppointmentRooms = new Set(); // appointmentId (string)

// Track authenticated identity per socket
const socketUsers = new Map(); // socketId -> { userId, role }

// Track appointment rooms that have already had both participants present at
// once, so a later rejoin can be told "this is a resume of an active call"
// (peer should renegotiate quickly) vs. an ordinary first-time join (peer
// should not be perturbed while a normal handshake is already in progress).
const roomActivated = new Map(); // appointmentId -> lastActivatedAt (ms epoch)
const roomState = { socketRooms, roomActivated };
// appointmentId -> the userId whose socket just dropped, from the moment the
// "disconnect" handler fires until either that same user rejoins (peer-socket-up)
// or the grace period expires without them (participant-left, which also
// clears this). Lets the still-connected side distinguish "the peer's network
// just dropped" from its own connection trouble well before the
// SOCKET_LEAVE_GRACE_MS grace period would otherwise tell it anything.
// Which participants of each appointment currently have a dropped socket - a
// SET per appointment (a single slot was overwritten when the second
// participant dropped too, losing the first one's "peer is back" signal).
const appointmentPresenceDown = createPresenceDownTracker();
// One pending "did they really leave?" grace timer per (appointmentId, userId).
// A rejoin cancels it and a fresh disconnect restarts it, so an old timer can
// never emit participant-left for someone who is connected - or who only
// dropped again moments ago. See the "disconnect" handler.
const appointmentLeaveTimers = createGraceTimerRegistry();
const appointmentLeaveKey = (appointmentId, userId) => `${String(appointmentId)}:${String(userId)}`;
// Admin-only call report (models/CallReport.js), built from the events below.
const callReportRecorder = createCallReportRecorder({ CallReport });
// socket role ("user" | "doctor") -> report role
const callReportRole = (role) => (role === "doctor" ? "doctor" : role === "user" ? "patient" : null);
// Entries persist across a room's transient auto-eviction (see the
// disconnect grace-timeout handler below) so a simultaneous-drop-and-
// reconnect still counts as a resume, not a first join — but that means
// there's no other prompt cleanup for appointments that end via crash/kill/
// permanent network loss without an explicit leave-appointment-room. Sweep
// stale entries on a TTL instead of letting the Map grow unbounded.
const ROOM_ACTIVATED_TTL_MS = Number(process.env.ROOM_ACTIVATED_TTL_MS || 24 * 60 * 60 * 1000);
function sweepRoomActivated() {
  const cutoff = Date.now() - ROOM_ACTIVATED_TTL_MS;
  for (const [appointmentId, activatedAt] of roomActivated) {
    if (activatedAt < cutoff) roomActivated.delete(appointmentId);
  }
}
setInterval(sweepRoomActivated, Math.min(ROOM_ACTIVATED_TTL_MS, 60 * 60 * 1000)).unref();

// Per-socket rate limits for signaling/chat events — see socketRateLimit.js
// for why this exists. Limits are generous relative to legitimate use
// (ICE candidates are naturally bursty during gathering; SDP offers/answers
// and chat/telemetry are not) so real users never notice them.
const chatMessageLimiter = makeSocketLimiter({ windowMs: 1000, max: 5 });
// max: 6. A normal appointment handshake is one SDP per side per second, but
// recovery paths legitimately burst above that: the patient's offer-answer
// watchdog does a rollback + re-offer, and the doctor now also sends an
// ICE-restart offer when the patient explicitly requests one (see
// VideoCall.jsx handleIceRestartRequest — it no longer returns early for the
// doctor). A bad reconnect can therefore produce offer + re-offer + answer
// inside one second. At max: 2 the SDP message that actually completed the
// handshake was being silently dropped, wedging the call at "connecting".
// 6 keeps headroom for that burst while still capping well below a flood.
const videoSdpLimiter = makeSocketLimiter({ windowMs: 1000, max: 6 });
const iceCandidateLimiter = makeSocketLimiter({ windowMs: 1000, max: 60 });
const iceRestartLimiter = makeSocketLimiter({ windowMs: 5000, max: 3 });
const cameraStateLimiter = makeSocketLimiter({ windowMs: 1000, max: 5 });
// Live transcript (flag TRANSCRIPTION_ENABLED): a speaker's browser sends a partial caption about 4 times a second plus the finals, so
// 12 a second is well above real use; "which language I read" changes rarely (and is re-sent when the other person joins or reconnects).
const captionLimiter = makeSocketLimiter({ windowMs: 1000, max: 12 });
const langChangedLimiter = makeSocketLimiter({ windowMs: 5000, max: 8 });
// caption-ack (reliable captions): one per finished caption received, plus a few repeats for resent ones.
const captionAckLimiter = makeSocketLimiter({ windowMs: 1000, max: 20 });
// tr-status: sent on changes AND as a heartbeat every ~3.5 s while a speaker's recognizer runs (the listener unmutes the real voice if
// nothing arrives for ~6 s). About 2 per 5 s in normal use; 20 leaves room for bursts (a rejoin re-sends the status).
const trStatusLimiter = makeSocketLimiter({ windowMs: 5000, max: 20 });
// Appointment-call "media-state" (mic + camera, with why): same shape and room as camera-state.
const mediaStateLimiter = makeSocketLimiter({ windowMs: 1000, max: 5 });
const callConnectedLimiter = makeSocketLimiter({ windowMs: 5000, max: 3 });
// call-stats: every 30s normally, every ~3s while an admin watches the report.
const callStatsLimiter = makeSocketLimiter({ windowMs: 2000, max: 2 });
const callWatchLimiter = makeSocketLimiter({ windowMs: 5000, max: 10 });
const callEventLimiter = makeSocketLimiter({ windowMs: 5000, max: 8 });
// Sent once for every new connection the other side must offer to, so quick
// refreshes and rejoins (plus Retry taps) send several in a row; 3 per 10s
// refused them. Still ends a client looping on it.
const peerRebuildRequestLimiter = makeSocketLimiter({ windowMs: 10000, max: 10 });
const telemetryLimiter = makeSocketLimiter({ windowMs: 1000, max: 10 });
const directChatLimiter = makeSocketLimiter({ windowMs: 1000, max: 5 });
// max: 6, matching videoSdpLimiter above. Direct Video Call guests are
// symmetric peers: both sides independently create their RTCPeerConnection
// and add tracks, so an initial "offer glare" (both sides firing
// onnegotiationneeded at once) is expected, and the polite side's rollback
// can itself re-trigger onnegotiationneeded, producing a real burst of up to
// 3 legitimate SDP messages (offer, re-offer, then the answer) within under a
// second. At max: 2, the answer that actually completes the handshake was
// being silently dropped by this limiter, leaving the call stuck at
// "connecting" forever. 6 keeps comfortable headroom for that burst while
// still capping well below anything a real flood needs.
const directSdpLimiter = makeSocketLimiter({ windowMs: 1000, max: 6 });
const directIceCandidateLimiter = makeSocketLimiter({ windowMs: 1000, max: 60 });
const directIceRestartLimiter = makeSocketLimiter({ windowMs: 5000, max: 3 });
const directManualRetryLimiter = makeSocketLimiter({ windowMs: 5000, max: 3 });
// Matches cameraStateLimiter above — same event shape, same room-scoped relay.
const directMediaStateLimiter = makeSocketLimiter({ windowMs: 1000, max: 5 });
const directMediaHealthLimiter = makeSocketLimiter({ windowMs: 10_000, max: 8 });
// Fired at most once or twice per side per call (connect, maybe a
// reconnect) — this cap only exists to stop a misbehaving/malicious client
// from spamming it, not to bound expected traffic.
const directCallConnectedLimiter = makeSocketLimiter({ windowMs: 5000, max: 3 });
// Clients send direct-call-stats every ~5s always, ~1-2s while an admin is
// watching (see DirectVideoCall.jsx) — generous headroom over that.
const directCallStatsLimiter = makeSocketLimiter({ windowMs: 1200, max: 2 });
// Coarse, per-socket guard against a single connection hammering PIN
// verification — the REAL brute-force defense is the IP+room/room-wide
// windows in utils/directPinAttemptLimiter.js, checked separately inside
// the handlers themselves.
const directPinVerifyLimiter = makeSocketLimiter({ windowMs: 10000, max: 8 });

// Signaling events that are refused (not in the room, malformed, rate limited)
// used to be dropped silently, which made a wedged call impossible to explain.
// Log the reason server-side and tell the sender, capped so a flooding client
// can't turn the replies into amplification.
const signalingErrorLimiter = makeSocketLimiter({ windowMs: 1000, max: 3 });
// Live transcription refusals have their own limit, so a burst of refused
// captions can never use up the replies that explain a wedged call.
const transcriptionErrorLimiter = makeSocketLimiter({ windowMs: 1000, max: 3 });
const TRANSCRIPTION_EVENTS = new Set(["caption", "lang-changed", "tr-status", "tr-consent", "caption-ack"]);
function rejectSignal(socket, event, code) {
  console.warn("[socket] signaling event rejected", { event, code, socketId: socket.id });
  if (code === "not_in_room") alertNotInRoom(socket);
  const limiter = TRANSCRIPTION_EVENTS.has(event) ? transcriptionErrorLimiter : signalingErrorLimiter;
  if (!limiter.allow(socket.id)) return undefined;
  socket.emit("signaling-error", { event, code, msg: "That request was not accepted (" + code + ")." });
  return undefined;
}

// One line each time a socket asks for, gets, or loses its place in an
// appointment room, so a later "not_in_room" can be explained. Socket ids and
// fixed codes only: no user, appointment or personal data.
function logRoomMembership(event, socketId, detail = "") {
  console.log(`[room] ${event} socket=${socketId}${detail ? ` ${detail}` : ""}`);
}

const callGateLimiter = makeSocketLimiter({ windowMs: 10_000, max: 6 });
const SOCKET_LIMITERS = [
  callGateLimiter,
  callConnectedLimiter,
  callStatsLimiter,
  callWatchLimiter,
  signalingErrorLimiter,
  transcriptionErrorLimiter,
  chatMessageLimiter,
  videoSdpLimiter,
  iceCandidateLimiter,
  iceRestartLimiter,
  cameraStateLimiter,
  captionLimiter,
  captionAckLimiter,
  langChangedLimiter,
  trStatusLimiter,
  mediaStateLimiter,
  peerRebuildRequestLimiter,
  telemetryLimiter,
  directChatLimiter,
  directSdpLimiter,
  directIceCandidateLimiter,
  directIceRestartLimiter,
  directManualRetryLimiter,
  callEventLimiter,
  directMediaStateLimiter,
  directMediaHealthLimiter,
  directCallConnectedLimiter,
  directCallStatsLimiter,
  directPinVerifyLimiter,
];

// Live captions and language changes between the two people of a call (see utils/speech/captionRelay.js). Off unless
// TRANSCRIPTION_ENABLED=true; nothing in it logs a payload.
const { createCaptionHandlers } = require("./utils/speech/captionRelay");
const { isTranscriptionEnabled: isLiveTranscriptEnabled } = require("./utils/speech/config");
const { getEnabledLanguageSet } = require("./utils/speech/languages");
// Per-call counts for the "[tr-call-report]" log lines (TRANSCRIPT_HEALTH_LOG on; counts and codes only). It only counts.
const { callReport: trCallReport } = require("./utils/speech/callReport");
const trRoleOf = (socket) => socketUsers.get(socket.id)?.role || socket.userRole;
const captionHandlers = createCaptionHandlers({
  isEnabled: isLiveTranscriptEnabled,
  getLanguages: () => getEnabledLanguageSet(),
  isInRoom: (socket, appointmentId) => isSocketInAppointmentRoom(socket, appointmentId),
  getSenderRole: (socket) => socketUsers.get(socket.id)?.role || socket.userRole,
  allowLang: (socketId) => langChangedLimiter.allow(socketId),
  allowCaption: (socketId) => captionLimiter.allow(socketId),
  allowAck: (socketId) => captionAckLimiter.allow(socketId),
  allowStatus: (socketId) => trStatusLimiter.allow(socketId),
  relay: (socket, appointmentId, event, payload) => {
    try { trCallReport.relayed(appointmentId, trRoleOf(socket), event); } catch { /* counting only */ }
    socket.to(appointmentRoomName(appointmentId)).emit(event, payload);
  },
  reject: (socket, event, code, appointmentId) => {
    if (appointmentId) { try { trCallReport.rejected(appointmentId, trRoleOf(socket), event, code); } catch { /* counting only */ } }
    return rejectSignal(socket, event, code);
  },
});

app.get("/api/admin/active-users", verifyAdminToken, adminOnly, (req, res) => {
  res.json({ activeUsers: onlineUsers.size });
});

// How long the "disconnect" handler waits before telling the peer someone
// left (see that handler, below) — long enough to ride out a brief mobile
// network blip without a false "left the call" notice, short enough that a
// genuine departure is still reported promptly. 30000, aligned with
// DIRECT_ROOM_LEAVE_GRACE_MS below: a mobile network blip can realistically take
// 20-50s to recover. It only delays the "participant left" notice.
const SOCKET_LEAVE_GRACE_MS = Number(process.env.SOCKET_LEAVE_GRACE_MS || 30000);

// HTTP server
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  path: "/socket.io/",
  allowEIO3: true,
  cors: {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["polling", "websocket"],
  connectTimeout: Number(process.env.SOCKET_CONNECT_TIMEOUT_MS || 45000),
  // Dead-peer detection: a peer whose network vanished is noticed after at
  // most pingInterval + pingTimeout (25s) instead of the old 25s + 30s = 55s.
  // 15s of silence on an already-open socket is still generous enough not to
  // false-disconnect slow mobile links (pongs are tiny).
  pingInterval: Number(process.env.SOCKET_PING_INTERVAL_MS || 10000),
  pingTimeout: Number(process.env.SOCKET_PING_TIMEOUT_MS || 15000),
  // No connectionStateRecovery, on purpose: it gives a reconnect the previous
  // socket id while the old half-open socket with that id may still be here, and
  // the old one's ping timeout then removes the live participant (all our
  // bookkeeping is keyed by socket id). Every client rejoins on "connect".
});

// Live translation call report: joins and leaves of each appointment room, a final line when it empties, and a line every 5 minutes.
// Watches socket.io's own room events only; it changes nothing about the rooms.
{
  const APPT_ROOM = /^appointment_([0-9a-f]{24})$/i;
  const roleOfId = (id) => socketUsers.get(id)?.role || io.sockets.sockets.get(id)?.userRole;
  const adapter = io.of("/").adapter;
  adapter.on("join-room", (room, id) => { const m = APPT_ROOM.exec(String(room)); if (m) { try { trCallReport.joined(m[1], roleOfId(id)); } catch { /* counting only */ } } });
  adapter.on("leave-room", (room, id) => { const m = APPT_ROOM.exec(String(room)); if (m) { try { trCallReport.left(m[1], roleOfId(id)); } catch { /* counting only */ } } });
  adapter.on("delete-room", (room) => { const m = APPT_ROOM.exec(String(room)); if (m) { try { trCallReport.roomEmpty(m[1]); } catch { /* logging only */ } } });
  trCallReport.start();
}

// Email module: tell open dashboards that mail changed (event carries only a mailbox id).
const emailEvents = require("./services/email/emailEvents");
emailEvents.setEmailEmitter((payload) => io.to(emailEvents.EMAIL_ROOM).emit(emailEvents.EVENT, payload));

// Admin dashboards: voice alert when a new patient registers (event carries only { id, name }).
const adminAlertEvents = require("./services/admin/adminAlertEvents");
adminAlertEvents.setAdminAlertEmitter((payload) => io.to(adminAlertEvents.ADMIN_ALERTS_ROOM).emit(adminAlertEvents.EVENT, payload));

app.set("io", io);
app.set("callReportRecorder", callReportRecorder);
app.set("evictDoctorFromAppointmentRoom", evictDoctorFromAppointmentRoom);
app.set("evictAllFromAppointmentRoom", evictAllFromAppointmentRoom);
// Reopening a completed appointment must lift the "terminated" block set by
// evictAllFromAppointmentRoom, otherwise nobody can rejoin for up to 5 minutes.
app.set("allowAppointmentRoomRejoin", (appointmentId) => {
  terminatedAppointmentRooms.delete(String(appointmentId));
});

io.engine.on("connection_error", (err) => {
  console.warn("[socket] connection_error", {
    code: err.code,
    message: err.message,
    context: err.context,
    origin: err.req?.headers?.origin,
    transport: err.req?._query?.transport,
  });
});

function parseCookieHeader(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([key, value]) => key && value)
      .map(([key, value]) => [key, decodeURIComponent(value)])
  );
}

async function validateSocketAccessToken(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type === "refresh" || !decoded.sid || !decoded.id || !decoded.role) return null;

    const session = await Session.findById(decoded.sid).select("userId role revokedAt").lean();
    if (!session || session.revokedAt) return null;
    if (session.userId !== String(decoded.id) || session.role !== decoded.role) return null;

    const revoked = await RevokedToken.exists({ sessionId: String(decoded.sid), userId: String(decoded.id) });
    if (revoked) return null;

    return {
      id: String(decoded.id),
      role: decoded.role,
      email: decoded.email || "",
      sid: String(decoded.sid),
    };
  } catch {
    return null;
  }
}

async function validateSocketRefreshToken(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== "refresh" || !decoded.sid || !decoded.id || !decoded.role) return null;

    const session = await Session.findById(decoded.sid).select("userId role revokedAt").lean();
    if (!session || session.revokedAt) return null;
    if (session.userId !== String(decoded.id) || session.role !== decoded.role) return null;

    return {
      id: String(decoded.id),
      role: decoded.role,
      email: decoded.email || "",
      sid: String(decoded.sid),
    };
  } catch {
    return null;
  }
}

function appointmentRoomName(appointmentId) {
  return `appointment_${appointmentId}`;
}

function getRequestedSocketIdentity(socket, requested = {}) {
  const requestedUserId = requested.userId;
  const requestedRole = requested.role;
  if (!requestedUserId && !requestedRole) return null;

  return Array.isArray(socket.authIdentities)
    ? socket.authIdentities.find((identity) =>
      (!requestedUserId || String(identity.id) === String(requestedUserId)) &&
      (!requestedRole || identity.role === requestedRole)
    ) || null
    : null;
}

function getSocketIdentity(socket, requested = {}) {
  const requestedIdentity = getRequestedSocketIdentity(socket, requested);
  if (requestedIdentity) {
    return { userId: String(requestedIdentity.id), role: requestedIdentity.role };
  }

  const liveIdentity = socketUsers.get(socket.id);
  const userId = liveIdentity?.userId || socket.userId;
  const role = liveIdentity?.role || socket.userRole;
  if (userId && role) return { userId: String(userId), role };

  // Last resort: an identity resolved from this connection's cookies/handshake
  // auth (io.use), for a socket that hasn't sent a "user-online" ping yet to
  // populate socketUsers. Purely additive — only reached when every check
  // above found nothing, so it can only make peer-presence detection more
  // accurate, never less.
  const cachedIdentity = Array.isArray(socket.authIdentities) ? socket.authIdentities[0] : null;
  if (cachedIdentity) return { userId: String(cachedIdentity.id), role: cachedIdentity.role };

  return null;
}

// True iff at least one live socket in `existingSocketIds` belongs to a real
// user other than `excludeUserId`. Used to decide whether a rejoining
// participant is actually resuming a call with someone else already present,
// as opposed to just seeing their own not-yet-disconnected pre-refresh
// socket (which briefly lingers in the room until its ping/pong timeout —
// see the "disconnect" handler). Counting raw socket ids instead of unique
// users here previously caused a rejoining participant's own stale socket to
// be mistaken for a peer.
function hasOtherUserInRoom(existingSocketIds, excludeUserId) {
  if (!existingSocketIds) return false;
  for (const sid of existingSocketIds) {
    const peerSocket = io.sockets.sockets.get(sid);
    if (!peerSocket) continue;
    const peerIdentity = getSocketIdentity(peerSocket);
    if (peerIdentity?.userId && String(peerIdentity.userId) !== String(excludeUserId)) {
      return true;
    }
  }
  return false;
}

// Capabilities of the participant in `roomSocketIds` who is NOT
// `excludeUserId` (i.e. the joining socket's peer), or null if nobody else is
// present. Same live-socket/identity walk as hasOtherUserInRoom.
function getPeerCapabilities(roomSocketIds, excludeUserId) {
  if (!roomSocketIds) return null;
  for (const sid of roomSocketIds) {
    const peerSocket = io.sockets.sockets.get(sid);
    if (!peerSocket) continue;
    const peerIdentity = getSocketIdentity(peerSocket);
    if (peerIdentity?.userId && String(peerIdentity.userId) !== String(excludeUserId)) {
      return socketCapabilities.get(sid) || sanitizeCapabilities(null);
    }
  }
  return null;
}

// Async, race-free identity resolution for a SPECIFIC requested role/userId.
// socket.authIdentities is a snapshot taken once, when this transport
// connection was first established, from whatever cookies existed then —
// it is not re-derived per event. A client can emit several events
// back-to-back (e.g. "user-online" then "join-appointment-room") that are
// each handled independently and asynchronously on the server, so nothing
// here can assume one has already finished priming shared state before the
// other runs. Every caller that needs a specific identity resolves it
// itself, the same way, rather than depending on ordering between events.
async function resolveSocketIdentity(socket, requested = {}) {
  // Fast path: already known to this connection (cookie-derived, or a token
  // validated earlier on this same connection — see below).
  const cached = getRequestedSocketIdentity(socket, requested);
  if (cached) return cached;

  // Slow path: an explicit, fresh bearer token was supplied — validate it
  // directly instead of relying on some other event to have primed
  // socket.authIdentities first.
  if (requested.token) {
    const tokenIdentity = await validateSocketAccessToken(requested.token);
    if (
      tokenIdentity &&
      (!requested.userId || String(tokenIdentity.id) === String(requested.userId)) &&
      (!requested.role || tokenIdentity.role === requested.role)
    ) {
      const already = socket.authIdentities.some(
        (i) => i.id === tokenIdentity.id && i.role === tokenIdentity.role,
      );
      if (!already) socket.authIdentities.push(tokenIdentity);
      return tokenIdentity;
    }
  }

  // Last resort: whatever is already registered on this socket — but ONLY
  // when the caller didn't ask for anything specific (a plain "still here"
  // ping). If a SPECIFIC role/userId was requested but couldn't be verified
  // by either the token or the cached identities, silently keeping a stale
  // registration risks resolving a doctor's request as an old patient
  // identity from earlier on this same connection — doing nothing is the
  // safe failure mode.
  if (!requested.role && !requested.userId && socket.userId && socket.userRole) {
    return {
      id: socket.userId,
      role: socket.userRole,
      email: socket.userEmail,
      sid: socket.sessionId,
    };
  }

  return null;
}

// The display name for chat messages sent over this socket: the signed-in user's own name (the same field the call page shows today),
// "Doctor" / "Patient" when there is none (what the page falls back to). Looked up once per socket and person, then remembered.
async function resolveChatSenderName(socket, role, userId) {
  const fallback = role === "doctor" ? "Doctor" : "Patient";
  const cached = socket.data && socket.data.chatSenderName;
  if (cached && cached.userId === String(userId || "") && cached.role === role) return cached.name;
  let name = "";
  try {
    const id = asObjectIdString(String(userId || ""));
    if (id) {
      const doc = await (role === "doctor" ? Doctor : User).findById(id).select("name").lean();
      if (doc && typeof doc.name === "string") name = doc.name.trim().slice(0, 200);
    }
  } catch {
    name = ""; // a failed lookup only means the fallback name is shown
  }
  const result = name || fallback;
  if (socket.data) socket.data.chatSenderName = { userId: String(userId || ""), role, name: result };
  return result;
}

function isSocketInAppointmentRoom(socket, appointmentId) {
  if (!appointmentId) return false;
  if (terminatedAppointmentRooms.has(String(appointmentId))) return false;
  const room = appointmentRoomName(appointmentId);
  return String(socketRooms.get(socket.id) || "") === String(appointmentId) && socket.rooms.has(room);
}

// Forcibly removes a specific doctor's socket(s) from an appointment's video
// call room — used when the appointment is reassigned to someone else while
// a call may be live. video-offer/answer/ice-candidate only check room
// membership (isSocketInAppointmentRoom), not DB authorization, per-message —
// this is what actually revokes access, at the moment it changes, without
// adding a DB check to every signaling message.
function evictDoctorFromAppointmentRoom(appointmentId, doctorUserId) {
  const room = appointmentRoomName(appointmentId);
  const socketIds = io.sockets.adapter.rooms.get(room);
  if (!socketIds) return;

  for (const socketId of Array.from(socketIds)) {
    const peerSocket = io.sockets.sockets.get(socketId);
    if (!peerSocket) continue;
    const identity = getSocketIdentity(peerSocket);
    if (identity?.role === "doctor" && String(identity.userId) === String(doctorUserId)) {
      callReportRecorder.onLeft({ appointmentId: String(appointmentId), role: "doctor", how: "removed_from_appointment" });
      peerSocket.emit("appointment-access-revoked", {
        appointmentId: String(appointmentId),
        msg: "You have been removed from this appointment.",
      });
      peerSocket.leave(room);
      socketRooms.delete(peerSocket.id);
      logRoomMembership("evicted", peerSocket.id, "why=doctor_removed");
    }
  }
}

// Forcibly removes EVERY participant (patient + doctor) from an appointment's
// room — used when the appointment's status itself changes to a terminal
// state (cancelled/completed) and continued room access is no longer valid
// for anyone, unlike reassignment above where only the outgoing doctor
// should be evicted.
function evictAllFromAppointmentRoom(appointmentId, { reason } = {}) {
  // Marked first, before the eviction loop below — so isSocketInAppointmentRoom
  // fails closed for this appointment even if a signaling event is already
  // in flight, or a socket the loop below can't find (e.g. adapter lag).
  const idStr = String(appointmentId);
  terminatedAppointmentRooms.add(idStr);
  setTimeout(() => terminatedAppointmentRooms.delete(idStr), 5 * 60 * 1000).unref();

  callReportRecorder.onCallEnded({ appointmentId: idStr, reason });
  directCallAlertEngine.appointmentEnded(idStr);

  const room = appointmentRoomName(appointmentId);
  const socketIds = io.sockets.adapter.rooms.get(room);
  if (!socketIds) return;

  for (const socketId of Array.from(socketIds)) {
    const peerSocket = io.sockets.sockets.get(socketId);
    if (!peerSocket) continue;
    peerSocket.emit("appointment-access-revoked", {
      appointmentId: String(appointmentId),
      msg: reason === "completed"
        ? "This appointment has been marked complete."
        : reason === "rescheduled"
          ? "This appointment has been rescheduled. Please join again at the new time."
          : "This appointment has been cancelled.",
      reason: reason || "unavailable",
    });
    peerSocket.leave(room);
    socketRooms.delete(peerSocket.id);
    logRoomMembership("evicted", peerSocket.id, "why=appointment_closed");
  }
}

async function canSocketAccessAppointment(socket, appointmentId, requestedIdentity = {}) {
  if (!appointmentId) return { allowed: false, reason: "missing_appointment" };

  let resolved;
  try {
    resolved = await resolveSocketIdentity(socket, requestedIdentity);
  } catch (err) {
    // Session/token lookup hit the DB and failed — transient, not "unauthenticated".
    console.error("[socket] identity resolution failed:", err?.message);
    return { allowed: false, reason: "server_error" };
  }
  if (!resolved) return { allowed: false, reason: "unauthenticated" };
  const identity = { userId: String(resolved.id), role: resolved.role };

  // Participant, not ended, and confirmed: see utils/appointmentRoomAccess.js.
  return decideAppointmentAccess(identity, appointmentId);
}

// ── Direct Video Room (ad-hoc, link-based, guest access — no login required) ──
// Fully independent of the appointment-based flow above and of the platform's
// user/doctor/admin auth system: no ownership check, no identity requirement —
// just "does this room exist, is it still active, and does it already have 2
// participants," same trust model as a Google Meet link. Participants are
// tracked by a client-generated guestId (not an authenticated identity) purely
// so a page refresh in the same tab is treated as a rejoin, not a 3rd seat.
const directRoomSockets = new Map(); // socketId -> { roomId, guestId, name }
// roomId -> the guestId whose socket just dropped — the direct-room analogue
// of appointmentSocketDown above (same purpose: an immediate, pre-grace-period
// "it's the peer, not you" signal for the still-connected side).
const directPresenceDown = createPresenceDownTracker();
// Direct-room analogue of appointmentLeaveTimers, keyed (roomId, guestId).
const directLeaveTimers = createGraceTimerRegistry();
const directPeerResume = createPeerResumeTracker();
const directLeaveKey = (roomId, guestId) => `${String(roomId)}:${String(guestId)}`;
// roomId -> {
//   initiatorGuestId,          // stable impolite-peer assignment (see below)
//   participantGuestIds: Set,  // every guestId ever seen in this room
//   seats: Map<guestId, ms>,   // held seats — value is "last seen" epoch ms
//   cleanupTimer,              // deferred teardown once the room is empty
// }
// Assigns the initiator/polite role once per guestId, the first time it's
// ever seen in a room, and keeps it stable across refreshes/reconnects.
// Recomputing this role from "who else is currently connected" (as before)
// flips both peers to "initiator" simultaneously whenever the original
// non-initiator refreshes while the other party is still connected, which
// deadlocks perfect-negotiation's offer-collision handling on both sides.
const directRoomRoles = new Map();

// PIN-based rooms (roomDoc.doctorPinEncrypted set) use this instead of
// directRoomRoles/its seat-by-guestId model above — two fixed slots,
// "doctor" and "patient", each owned by whichever session currently holds
// that role (see utils/directSessionToken.js). The DB's own
// doctorSession/patientSession fields are the real source of truth (they
// survive a restart); this map is just the live view — rebuilt lazily,
// per room, the next time anyone actually joins it. roomId -> {
//   doctor: { guestId, socketId, sessionId, lastTakeoverAt } | null,
//   patient: { ... } | null,
//   displacedTabs: Set<tabId>,  // tabs replaced by a newer one — see handlePinRoomJoin
// }
const directPinRoomSlots = new Map();
function getPinRoomEntry(roomId) {
  let entry = directPinRoomSlots.get(roomId);
  if (!entry) {
    entry = { doctor: null, patient: null, displacedTabs: new Set() };
    directPinRoomSlots.set(roomId, entry);
  }
  return entry;
}
// Minimum time between two takeovers of the SAME role slot — without this,
// two devices that both believe they're the legitimate participant could
// keep bouncing the seat back and forth indefinitely.
const DIRECT_PIN_TAKEOVER_COOLDOWN_MS = 10_000;

// A participant who drops out mid-call (page refresh, a brief network loss,
// a Wi-Fi <-> cellular switch) keeps their seat reserved for this long, so a
// third person who also has the link can't slip into it before they get
// back — which previously locked the original participant out of their own
// call with a "meeting already has two participants" error. A deliberate
// "Leave call" gives the seat up immediately (see leave-direct-room), so
// this window only ever holds a seat open for an *unintended* disconnect.
const DIRECT_ROOM_SEAT_RESERVATION_MS = Math.max(
  5000,
  Number(process.env.DIRECT_ROOM_SEAT_RESERVATION_MS || 60000),
);

// How long the direct-room "disconnect" handler waits before telling the peer
// someone left. Longer than the appointment flow's SOCKET_LEAVE_GRACE_MS
// (15s) because a guest-link call has no login to fall back on and the seat
// is held for DIRECT_ROOM_SEAT_RESERVATION_MS anyway — so a 20-50s mobile
// blip should reconnect silently instead of flashing "the other participant
// left" and forcing a from-scratch renegotiation. Capped at the seat
// reservation so the notice never outlives the seat itself.
const DIRECT_ROOM_LEAVE_GRACE_MS = Math.min(
  DIRECT_ROOM_SEAT_RESERVATION_MS,
  Math.max(5000, Number(process.env.DIRECT_ROOM_LEAVE_GRACE_MS || 30000)),
);

// How long a held seat's socket gets to ack a presence-ping before its seat
// is considered dead and handed to a new guestId trying to join a "full"
// room — see tryTakeOverDeadSeat. Only used when the seat's socket is still
// technically connected (a live-but-frozen tab); a seat with NO live socket
// at all is freed instantly, no wait. Real fix for a false "room full":
// switching browsers/apps (a WhatsApp in-app browser handing off to Chrome,
// or any other device switch) always mints a new guestId — see
// getOrCreateGuestId's own comment in DirectVideoCall.jsx — so the old
// guestId's reserved seat must not permanently block the same human
// rejoining under a new identity.
const PRESENCE_CHECK_TIMEOUT_MS = 3000;

// Phase 3 (DirectRoomEvent persistence + admin Calls/report pages): default
// ON everywhere, including dev/e2e, so it needs no extra setup there —
// explicitly set DIRECT_ROOM_EVENTS_ENABLED=false to turn it off. The call
// itself (join/signaling/media) never depends on this flag either way: it
// only gates whether logDirectRoom() also persists a DirectRoomEvent
// alongside its existing console.info line, so turning it off just means
// the admin Calls/report pages have nothing to show — the call works
// exactly the same.
const DIRECT_ROOM_EVENTS_ENABLED = process.env.DIRECT_ROOM_EVENTS_ENABLED !== "false";

// Phase 5.1: live admin monitoring. ON by default everywhere — turning it
// off just means the admin report's "Live" view has nothing to show; the
// call itself never depends on it.
const DIRECT_CALL_LIVE_MONITOR_ENABLED = process.env.DIRECT_CALL_LIVE_MONITOR_ENABLED !== "false";
// roomId -> Set<adminSocketId> currently watching. Only ever touched by the
// admin-watch/-unwatch handlers and the admin disconnect cleanup below.
const directRoomWatchers = new Map();
function directMonitorRoomName(roomId) {
  return `direct_monitor_${roomId}`;
}

// `${roomId}:${guestId}` -> { quality, loggedAt } — direct-call-stats now
// arrives continuously (every ~5s, faster while watched), so persisting a
// network_quality DirectRoomEvent on every message would make timeline
// noise proportional to call length. Only write one on a real bucket change
// or a 30s heartbeat (mirrors the old client-side gate this replaces).
const directLastLoggedQuality = new Map();
const DIRECT_QUALITY_HEARTBEAT_MS = 30_000;

// guestId -> { reason, at } — a best-effort hint for why a socket is about
// to disconnect, set either by the client (direct-call-problem, right
// before things go wrong) or the /leaving sendBeacon endpoint (pagehide).
// The generic "disconnect" handler below consumes it if still fresh,
// otherwise falls back to Socket.IO's own raw reason or "unknown" — see the
// fixed disconnect_reason vocabulary in directVideoRoomController.js.
const directExpectedDisconnectReason = new Map();
const DIRECT_DISCONNECT_HINT_TTL_MS = 20_000;
// Reasons a participant is allowed to self-report via direct-call-problem —
// deliberately excludes the server-only reasons (admin_ended,
// pin_regenerated, session_taken_over, link_expired, ping_timeout, unknown),
// which the server already knows for certain and a client has no business
// claiming.
const DIRECT_CLIENT_REPORTABLE_REASONS = new Set([
  "network_lost",
  "ice_failed",
  "permission_denied",
  "device_busy",
  "in_app_browser",
  "unsupported_browser",
]);
function isAdminSocket(socket) {
  return socket.userRole === "admin" || socket.userRole === "superadmin";
}

// Admin call report, live view: appointmentId -> Set(admin socket ids). Watchers
// join callMonitorRoomName(...) which participants never join, so live stats
// reach admins only. Participants are told only that the sampling rate may go up.
const appointmentCallWatchers = new Map();
const callMonitorRoomName = (appointmentId) => `call_monitor_${appointmentId}`;

// Phase 4: admin alerts (email + in-app). See utils/directCallAlerts.js for
// the flag/debounce/trigger logic — this just wires the real Mongo model,
// mailer, and report-link builder into it. Like DIRECT_ROOM_EVENTS_ENABLED
// above, this never gates the call itself, only whether an admin gets
// notified about it.
const directCallAlertEngine = createAlertEngine({
  AlertModel: DirectCallAlert,
  sendEmailFn: sendEmail,
  buildListUrl: (kind) => {
    const origin = String(process.env.FRONTEND_URL || "").split(",")[0].trim();
    const page = kind === "appointment" ? "appointments" : "direct-video-consultation";
    return origin ? `${origin.replace(/\/+$/, "")}/admin-dashboard/${page}` : "";
  },
  appointmentExistsFn: async (id) =>
    Boolean((await Appointment.exists({ _id: id })) || (await CategoryConsultation.exists({ _id: id }))),
  roomLookupFn: (roomId) => DirectVideoRoom.findOne({ roomId }).select("doctorName").lean(),
});

function getDirectRoomEntry(roomId) {
  let entry = directRoomRoles.get(roomId);
  if (!entry) {
    entry = {
      initiatorGuestId: null,
      participantGuestIds: new Set(),
      seats: new Map(),
      cleanupTimer: null,
    };
    directRoomRoles.set(roomId, entry);
  }
  return entry;
}

// guestIds that currently have at least one live socket in the room.
function connectedGuestIdsForRoom(roomId) {
  const ids = new Set();
  for (const meta of directRoomSockets.values()) {
    if (String(meta.roomId) === String(roomId) && meta.guestId) ids.add(meta.guestId);
  }
  return ids;
}

// socket.ids of every currently-live socket for one specific guestId in one
// room (normally 0 or 1, but a guest can briefly hold 2 — see the duplicate
// tab/session eviction in join-direct-room).
function liveSocketIdsForGuest(roomId, guestId) {
  const ids = [];
  for (const [sid, meta] of directRoomSockets) {
    if (String(meta.roomId) === String(roomId) && meta.guestId === guestId) ids.push(sid);
  }
  return ids;
}

// Called only when a brand-new guestId's join is about to be rejected as
// "full". A seat with no live socket at all is freed immediately (the
// overwhelmingly common real case — the previous participant actually left
// or their tab/app died). A seat that still has a live socket gets a bounded
// presence-ping first (all remaining seats checked in parallel, so this adds
// at most ~PRESENCE_CHECK_TIMEOUT_MS once, not once per seat) — only taken
// over if NONE of its sockets ack in time, which then tells that socket why
// (direct-seat-taken-over) and closes it out of the room. A seat whose
// socket acks is left alone: a third, genuinely live participant is still
// correctly rejected. Returns true if at least one seat was freed.
async function tryTakeOverDeadSeat(roomId, roomEntry, room, newGuestId, maxParticipants) {
  // Pass 1: seats with zero live sockets — no wait, no ambiguity.
  for (const heldGuestId of [...roomEntry.seats.keys()]) {
    if (heldGuestId === newGuestId) continue;
    if (liveSocketIdsForGuest(roomId, heldGuestId).length === 0) {
      roomEntry.seats.delete(heldGuestId);
      logDirectRoom("seat_taken_over", {
        roomId,
        guestId: heldGuestId,
        newGuestId,
        reason: "dead_socket",
      });
    }
  }
  if (roomEntry.seats.size < maxParticipants) return true;

  // Pass 2: whatever's left still has a live socket — presence-check every
  // remaining held seat in parallel.
  const stillHeld = [...roomEntry.seats.keys()].filter((g) => g !== newGuestId);
  const outcomes = await Promise.all(
    stillHeld.map(async (heldGuestId) => {
      const liveSocketIds = liveSocketIdsForGuest(roomId, heldGuestId);
      const acks = await Promise.all(
        liveSocketIds.map(async (sid) => {
          const staleSocket = io.sockets.sockets.get(sid);
          if (!staleSocket) return false;
          logDirectRoom("presence_ping_sent", { roomId, guestId: heldGuestId, socketId: sid });
          try {
            await staleSocket.timeout(PRESENCE_CHECK_TIMEOUT_MS).emitWithAck("presence-ping", {});
            logDirectRoom("presence_ping_acked", { roomId, guestId: heldGuestId, socketId: sid });
            return true;
          } catch {
            logDirectRoom("presence_ping_timed_out", { roomId, guestId: heldGuestId, socketId: sid });
            return false;
          }
        }),
      );
      return { heldGuestId, liveSocketIds, responsive: acks.some(Boolean) };
    }),
  );

  let freedAny = false;
  for (const { heldGuestId, liveSocketIds, responsive } of outcomes) {
    if (responsive) continue;
    // Re-check the seat is still there (and still ours to take) — a
    // concurrent event (e.g. that guest leaving normally) could have already
    // resolved it while we were awaiting the pings above.
    if (!roomEntry.seats.has(heldGuestId)) continue;
    roomEntry.seats.delete(heldGuestId);
    freedAny = true;
    logDirectRoom("seat_taken_over", {
      roomId,
      guestId: heldGuestId,
      newGuestId,
      reason: "unresponsive_socket",
    });
    for (const sid of liveSocketIds) {
      const staleSocket = io.sockets.sockets.get(sid);
      if (!staleSocket) continue;
      staleSocket.emit("direct-seat-taken-over", {
        msg: "This call is now open in another browser or device.",
      });
      staleSocket.leave(room);
      directRoomSockets.delete(sid);
    }
  }
  return freedAny;
}

// Admin action ("Clear stuck seats", server.js's Phase 3.4): evicts every
// held seat that's dead (no live socket) or unresponsive (fails the same
// ~3s presence-ping tryTakeOverDeadSeat uses), and NONE else — a seat whose
// socket acks is left completely alone, so an active, healthy call is never
// touched by this action. Unlike tryTakeOverDeadSeat, there's no new guest
// waiting to admit and no capacity threshold to stop early at: every
// held seat is checked. Returns the list of guestIds actually cleared.
async function clearStuckDirectSeats(roomId) {
  const roomEntry = directRoomRoles.get(roomId);
  if (!roomEntry) return [];
  const room = directRoomName(roomId);
  const cleared = [];

  for (const heldGuestId of [...roomEntry.seats.keys()]) {
    if (liveSocketIdsForGuest(roomId, heldGuestId).length === 0) {
      roomEntry.seats.delete(heldGuestId);
      cleared.push(heldGuestId);
    }
  }

  const stillHeld = [...roomEntry.seats.keys()];
  const outcomes = await Promise.all(
    stillHeld.map(async (heldGuestId) => {
      const liveSocketIds = liveSocketIdsForGuest(roomId, heldGuestId);
      const acks = await Promise.all(
        liveSocketIds.map(async (sid) => {
          const staleSocket = io.sockets.sockets.get(sid);
          if (!staleSocket) return false;
          try {
            await staleSocket.timeout(PRESENCE_CHECK_TIMEOUT_MS).emitWithAck("presence-ping", {});
            return true;
          } catch {
            return false;
          }
        }),
      );
      return { heldGuestId, liveSocketIds, responsive: acks.some(Boolean) };
    }),
  );

  for (const { heldGuestId, liveSocketIds, responsive } of outcomes) {
    if (responsive) continue;
    if (!roomEntry.seats.has(heldGuestId)) continue;
    roomEntry.seats.delete(heldGuestId);
    cleared.push(heldGuestId);
    for (const sid of liveSocketIds) {
      const staleSocket = io.sockets.sockets.get(sid);
      if (!staleSocket) continue;
      staleSocket.emit("direct-seat-taken-over", {
        msg: "This call is now open in another browser or device.",
      });
      staleSocket.leave(room);
      directRoomSockets.delete(sid);
    }
  }
  return cleared;
}

// Admin action ("Force end call", server.js's Phase 3.4): disconnects every
// live socket currently in the room with a clear reason, and drops all
// seat/role bookkeeping for it — unlike clearStuckDirectSeats, this
// deliberately affects a healthy, live call too (that's the point — an
// admin explicitly ending it), which is why the caller must have already
// confirmed with the admin before calling this. Returns how many sockets
// were disconnected.
function forceEndDirectCall(roomId) {
  const room = directRoomName(roomId);
  const socketIds = Array.from(io.sockets.adapter.rooms.get(room) || []);
  for (const sid of socketIds) {
    const s = io.sockets.sockets.get(sid);
    if (!s) continue;
    const meta = directRoomSockets.get(sid);
    s.emit("direct-room-closed", { msg: "The admin ended this call, please rejoin." });
    s.leave(room);
    directRoomSockets.delete(sid);
    if (meta?.guestId) {
      logDirectRoom("disconnected", {
        roomId,
        guestId: meta.guestId,
        socketId: sid,
        role: meta.role,
        disconnect_reason: "admin_ended",
      });
    }
  }
  clearDirectRoomRoles(roomId);
  return socketIds.length;
}

// Release seats held by guests who are neither connected right now nor still
// within their post-disconnect reservation window.
function pruneDirectRoomSeats(roomId, entry = directRoomRoles.get(roomId)) {
  if (!entry) return;
  const now = Date.now();
  const connected = connectedGuestIdsForRoom(roomId);
  for (const [guestId, lastSeenAt] of entry.seats) {
    if (connected.has(guestId)) continue;
    if (now - lastSeenAt > DIRECT_ROOM_SEAT_RESERVATION_MS) {
      entry.seats.delete(guestId);
      logDirectRoom("seat_reservation_expired", {
        roomId,
        guestId,
        heldForMs: now - lastSeenAt,
      });
    }
  }
}

// Tear down a room's role/seat bookkeeping once it has no live sockets — but
// not before any still-reserved seats have had their full window to
// reconnect (this is what covers both participants dropping at once).
function scheduleDirectRoomRolesCleanup(roomId) {
  const entry = directRoomRoles.get(roomId);
  if (!entry) return;
  if (connectedGuestIdsForRoom(roomId).size > 0) return; // someone is still here
  pruneDirectRoomSeats(roomId, entry);
  if (entry.seats.size === 0) {
    clearDirectRoomRoles(roomId);
    return;
  }
  if (entry.cleanupTimer) clearTimeout(entry.cleanupTimer);
  const now = Date.now();
  let newestReservation = 0;
  for (const lastSeenAt of entry.seats.values()) {
    newestReservation = Math.max(newestReservation, lastSeenAt);
  }
  const delay = Math.max(
    1000,
    DIRECT_ROOM_SEAT_RESERVATION_MS - (now - newestReservation) + 1000,
  );
  entry.cleanupTimer = setTimeout(() => {
    const current = directRoomRoles.get(roomId);
    if (!current) return;
    current.cleanupTimer = null;
    scheduleDirectRoomRolesCleanup(roomId);
  }, delay);
}

// Off by default. See getDirectRoomRole.
const DIRECT_STABLE_HANDSHAKE_ENABLED = /^(1|true|on|yes)$/i.test(String(process.env.DIRECT_STABLE_HANDSHAKE || "").trim());

function getDirectRoomRole(roomId, guestId) {
  const entry = getDirectRoomEntry(roomId);

  const isReturningGuest = entry.participantGuestIds.has(guestId);
  entry.participantGuestIds.add(guestId);

  // DIRECT_STABLE_HANDSHAKE: the recorded initiator may be gone for good (its seat
  // was taken over or expired, and it has no live socket). Left as it is, every
  // newcomer is "not the initiator": both sides then wait to be called, or both
  // answer each other's first offer, and the first connection fails. The first
  // newcomer after that takes the role, so exactly one side makes the offer.
  const initiatorGone =
    DIRECT_STABLE_HANDSHAKE_ENABLED &&
    entry.initiatorGuestId &&
    entry.initiatorGuestId !== guestId &&
    !entry.seats.has(entry.initiatorGuestId) &&
    !connectedGuestIdsForRoom(roomId).has(entry.initiatorGuestId);

  if (!entry.initiatorGuestId || initiatorGone) {
    // First guest ever seen in this room becomes (and remains) the
    // initiator/impolite peer, whether this is their first join or not.
    entry.initiatorGuestId = guestId;
    return { isInitiator: true, isReturningGuest };
  }

  return { isInitiator: entry.initiatorGuestId === guestId, isReturningGuest };
}

function clearDirectRoomRoles(roomId) {
  const entry = directRoomRoles.get(roomId);
  if (entry?.cleanupTimer) clearTimeout(entry.cleanupTimer);
  directRoomRoles.delete(roomId);
  directCallAlertEngine.cleanupRoom(roomId);
  // Phase 5.1: a room can fully close while still being watched (admin left
  // the Live view open past the call ending) — drop the bookkeeping so it
  // doesn't linger until that admin socket disconnects.
  directRoomWatchers.delete(roomId);
  directPinRoomSlots.delete(roomId);
  directPeerResume.forget(roomId);
  for (const key of directLastLoggedQuality.keys()) {
    if (key.startsWith(`${roomId}:`)) directLastLoggedQuality.delete(key);
  }
}
const DIRECT_ROOM_ID_PATTERN = /^[a-f0-9]{16,128}$/i;
const DIRECT_GUEST_ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

function directRoomName(roomId) {
  return `direct_room_${roomId}`;
}

function sanitizeGuestName(name) {
  const trimmed = String(name || "").trim().slice(0, 60);
  return trimmed || "Guest";
}

function isSocketInDirectRoom(socket, roomId) {
  if (!roomId) return false;
  const meta = directRoomSockets.get(socket.id);
  const room = directRoomName(roomId);
  return !!meta && String(meta.roomId) === String(roomId) && socket.rooms.has(room);
}

// A join that was answered with a refusal instead of a confirmation. Without this
// line a socket that was only ever refused never appears in the logs (the 4 Dec
// incident). Console only, nothing is stored. Deliberately masked: room id first
// 8 characters, a fixed reason code, role and socket id. Never a PIN, token,
// guest id or full room/appointment id.
function maskRoomId(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]+$/.test(id) ? id.slice(0, 8) : "-";
}
// Counted only for a room that is live on this server, so a made-up id sent by a
// stranger counts for nothing. socket.data.signalRoom: see onAny at connection.
function alertNotInRoom(socket) {
  const { kind, roomId } = socket.data.signalRoom || {};
  if (!roomId) return;
  const live = kind === "appointment" ? io.sockets.adapter.rooms.has(appointmentRoomName(roomId)) : directRoomRoles.has(roomId);
  if (live) directCallAlertEngine.notInRoom({ kind, roomId });
}

// A join was accepted: stop the "cannot join" wait, and once two different
// people are in the room start waiting for media.
function alertAppointmentJoined(appointmentId, party) {
  const id = String(appointmentId);
  directCallAlertEngine.joinSucceeded({ kind: "appointment", roomId: id, party });
  const members = io.sockets.adapter.rooms.get(appointmentRoomName(appointmentId)) || new Set();
  const people = new Set([...members].map((sid) => String(socketUsers.get(sid)?.userId || io.sockets.sockets.get(sid)?.userId || sid)));
  if (people.size >= 2) directCallAlertEngine.appointmentBothIn(id);
}

function logJoinRefused(kind, socket, roomId, reason, role, party = socket.id) {
  directCallAlertEngine.joinRefused({ kind, roomId, party, reason });
  console.log(
    `[join-refused] kind=${kind} room=${maskRoomId(roomId)} role=${String(role || "-").replace(/[^A-Za-z0-9_]/g, "_").slice(0, 20)} socket=${socket.id} reason=${String(reason || "unknown").replace(/[^A-Za-z0-9_]/g, "_").slice(0, 40)}`
  );
}

function roleDisplayName(role) {
  return role === "doctor" ? "Doctor" : "Patient";
}

// join-direct-room's PIN-room branch — everything the legacy (no-PIN)
// branch does (seat/presence timing heuristics, room-full rejection) is
// replaced here by two fixed, named slots whose ownership is decided by a
// signed session token, not join order. See utils/directSessionToken.js
// and the doctorSession/patientSession fields on DirectVideoRoom.
// A different guest id has taken over a PIN role (a new browser or device). The
// guest that held it before is not who the other side is waiting for any more,
// so its leave timer and its "socket down" state must not outlive it: left alone,
// the timer tells the other side "participant left" 30 s later although the role
// is held again. Only called once the new holder has really joined.
function releaseReplacedRoleHolder(roomId, room, oldGuestId, newGuestId, socket) {
  if (!oldGuestId || oldGuestId === newGuestId) return;
  directLeaveTimers.cancel(directLeaveKey(roomId, oldGuestId));
  if (directPresenceDown.clearDown(roomId, oldGuestId)) socket.to(room).emit("direct-peer-socket-up");
}

async function handlePinRoomJoin(socket, roomDoc, { roomId, guestId, sessionToken, tabId: rawTabId }) {
  const decoded = sessionToken ? verifySessionToken(sessionToken) : null;
  if (!decoded || String(decoded.roomId) !== String(roomId) || (decoded.role !== "doctor" && decoded.role !== "patient")) {
    logJoinRefused("direct", socket, roomId, "pin_required", undefined);
    socket.emit("direct-room-error", { code: "pin_required", msg: "Please enter the PIN to join." });
    return;
  }
  const { role, sessionId } = decoded;
  const sessionField = role === "doctor" ? "doctorSession" : "patientSession";
  if (!roomDoc[sessionField]?.sessionId || roomDoc[sessionField].sessionId !== sessionId) {
    logJoinRefused("direct", socket, roomId, "session_superseded", role);
    socket.emit("direct-session-superseded", { msg: "Your session has ended. Please enter the new PIN." });
    return;
  }

  const room = directRoomName(roomId);
  const slots = getPinRoomEntry(roomId);
  const current = slots[role];

  // Optional per-page-load id (older web builds send none). A tab that has been
  // replaced stays replaced, even if it was offline at the time and so never
  // received the notice; otherwise its automatic rejoin would take the seat back
  // and the two tabs would keep knocking each other out. Reloading the page
  // gives a new tabId, which is how the user deliberately moves the call back.
  const tabId = typeof rawTabId === "string" && DIRECT_GUEST_ID_PATTERN.test(rawTabId) ? rawTabId : "";
  const duplicateNotice = { msg: "This meeting was opened in another tab or window." };
  if (tabId && slots.displacedTabs.has(tabId)) {
    logJoinRefused("direct", socket, roomId, "duplicate_tab", role);
    socket.emit("direct-duplicate-session", duplicateNotice);
    return;
  }
  if (tabId && current?.tabId && current.tabId !== tabId) slots.displacedTabs.add(current.tabId);

  // Evict a stale socket for the SAME role+session — a refresh or duplicate
  // tab, not a different device (a different device would carry a
  // different, no-longer-current sessionId and would have been rejected
  // above already). Tell it, so it stops instead of carrying on half-connected.
  if (current?.socketId && current.socketId !== socket.id) {
    const staleSocket = io.sockets.sockets.get(current.socketId);
    if (staleSocket) {
      staleSocket.leave(room);
      directRoomSockets.delete(current.socketId);
      staleSocket.emit("direct-duplicate-session", duplicateNotice);
      logDirectRoom("stale_socket_evicted", { roomId, guestId: current.guestId, socketId: current.socketId, role });
    }
  }

  // A resume (peer should proactively renegotiate) iff this exact session
  // already held the slot before — i.e. this isn't the first join-direct-
  // room call right after verify-direct-pin created it.
  const resumedCall = current?.sessionId === sessionId;

  // Whoever held this role before (directly, or before a takeover that has just
  // handed it to this guest) no longer does.
  const previousGuestId = current?.guestId && current.guestId !== guestId ? current.guestId : current?.previousGuestId;
  releaseReplacedRoleHolder(roomId, room, previousGuestId, guestId, socket);

  slots[role] = { guestId, socketId: socket.id, sessionId, tabId, lastTakeoverAt: current?.lastTakeoverAt || 0 };
  directRoomSockets.set(socket.id, { roomId, guestId, name: roleDisplayName(role), role });
  socket.join(room);
  directLeaveTimers.cancel(directLeaveKey(roomId, guestId));

  if (directPresenceDown.clearDown(roomId, guestId)) {
    socket.to(room).emit("direct-peer-socket-up");
  }

  const now = new Date();
  DirectVideoRoom.updateOne({ roomId }, { $set: { lastActivityAt: now } }).catch(() => {});
  DirectVideoRoom.updateOne({ roomId, firstJoinedAt: null }, { $set: { firstJoinedAt: now } }).catch(() => {});

  const maskedIp = resolveMaskedIp(socket);
  logDirectRoom("joined", {
    roomId,
    guestId,
    socketId: socket.id,
    role,
    resumedCall,
    ...(maskedIp ? { maskedIp } : {}),
  });
  void reportConnectionNetwork(socket, { kind: "direct", roomId, guestId, role });

  // isInitiator mirrors the legacy join flow's field so the existing
  // WebRTC-offerer logic in the frontend needs no PIN-specific branch —
  // the doctor always initiates, deterministically (unlike the legacy
  // first-to-join heuristic, which has no meaning here).
  socket.emit("direct-room-joined", { roomId, role, isInitiator: role === "doctor", resumedCall });

  const otherRole = role === "doctor" ? "patient" : "doctor";
  const otherSlot = slots[otherRole];
  if (otherSlot?.socketId) {
    const otherSocket = io.sockets.sockets.get(otherSlot.socketId);
    if (otherSocket) {
      const peerResumed = directPeerResume.peerResumed({
        roomId,
        joinerResumed: resumedCall,
        firstJoinedAt: roomDoc.firstJoinedAt,
        enabled: firstJoinFixEnabled(process.env.RTC_FIRST_JOIN_FIX),
      });
      socket.emit("direct-peer-joined", { name: roleDisplayName(otherRole), resumedCall: peerResumed });
      otherSocket.emit("direct-peer-joined", { name: roleDisplayName(role), resumedCall: peerResumed });
    }
  }
}

// Admin "regenerate PIN and end current session" — force-disconnects
// whichever live socket currently holds that role's slot, if any. Exposed
// via app.set("endDirectRoomSession", ...) below for
// directVideoRoomController.js's regeneratePin to call. The DB side of
// clearing the session was already done by the controller before this
// runs; this only handles the live socket.
function endDirectRoomSession(roomId, role, message) {
  const slots = directPinRoomSlots.get(roomId);
  const slot = slots?.[role];
  if (!slot) return;
  const room = directRoomName(roomId);
  if (slot.socketId) {
    const liveSocket = io.sockets.sockets.get(slot.socketId);
    if (liveSocket) {
      liveSocket.emit("direct-session-superseded", { msg: message });
      liveSocket.leave(room);
      directRoomSockets.delete(slot.socketId);
      logDirectRoom("disconnected", {
        roomId,
        guestId: slot.guestId,
        socketId: slot.socketId,
        role,
        disconnect_reason: "pin_regenerated",
      });
    }
  }
  slots[role] = null;
}

// Shared role derivation — almost no call site actually knows/passes
// `role` explicitly, so this fills it in from whichever room model applies
// (PIN rooms carry it on directRoomSockets already; legacy rooms derive it
// from directRoomRoles' initiator/participant sets).
function resolveDirectGuestRole(roomId, guestId, explicitRole) {
  if (explicitRole) return explicitRole;
  if (!roomId || !guestId) return "";
  if (callReportV3Enabled()) {
    // CALL_REPORT_V3: events a client triggers (auto_reconnect, precall_check, ...) name no
    // role; a PIN room knows it from the seat, even after the socket has gone.
    const slots = directPinRoomSlots.get(roomId);
    if (slots?.doctor?.guestId === guestId) return "doctor";
    if (slots?.patient?.guestId === guestId) return "patient";
    for (const meta of directRoomSockets.values()) {
      if (meta.guestId === guestId && String(meta.roomId) === String(roomId) && meta.role) return meta.role;
    }
  }
  const entry = directRoomRoles.get(roomId);
  if (entry?.initiatorGuestId === guestId) return "initiator";
  if (entry?.participantGuestIds.has(guestId)) return "guest";
  return "";
}

// CALL_REPORT_V3: where a participant connected from (country + network, from offline
// databases; the address itself is never stored) and whether that looks like a VPN/proxy.
// Fire-and-forget after a join: it can never delay or fail one. A hint is also sent to that
// participant's own socket, once, so the page can show a non-blocking notice.
async function reportConnectionNetwork(socket, { kind, roomId, appointmentId, guestId, role, userId }) {
  try {
    if (!callReportV3Enabled() || !ipLoggingEnabled()) return;
    const info = await lookupNetwork(getSocketClientIp(socket));
    if (!info) return;
    let usualCountryIso = "";
    if (role === "doctor" && userId) {
      const user = await User.findById(userId).select("country").lean();
      usualCountryIso = countryIsoFromName(user?.country);
    }
    const hint = vpnHint({ ipCountryIso: info.countryIso, usualCountryIso, network: info.network });
    const detail = {
      ...(info.country ? { country: info.country } : {}),
      ...(info.network ? { network: info.network } : {}),
      ...(hint ? { hint } : {}),
    };
    if (kind === "direct") {
      logDirectRoom("network_info", { roomId, guestId, role, socketId: socket.id, ...detail });
    } else {
      callReportRecorder.onNetwork({ appointmentId: String(appointmentId), role, ...detail });
    }
    if (hint && socket.connected) socket.emit("vpn-hint", { hint });
  } catch (err) {
    console.warn("[call-report] network info not recorded:", err.message);
  }
}

// Structured, one-line-per-event logging for the direct-room lifecycle —
// logging only, never used for any behavior/decision. Added after a real
// incident ("2 participants already joined" on a call that never connected)
// turned out to have no server-side trace at all to diagnose from: every
// rejection was only ever socket.emit'd to the client, never logged here.
// roomId/guestId are opaque, non-secret tokens (see DIRECT_ROOM_ID_PATTERN /
// DIRECT_GUEST_ID_PATTERN) — safe to log in full, unlike an auth token.
// People waiting at the pre-call camera/mic gate (see the "call-gate" handler).
const gateWatch = createGateWatch({
  onAbandon: ({ kind, roomId, guestId, appointmentId, appointmentKind, role, checks }) => {
    if (kind === "direct") logDirectRoom("gate_abandoned", { roomId, guestId, role, checks });
    else callReportRecorder.onGateAbandoned({ appointmentId, kind: appointmentKind, role, checks });
  },
});

// Who is at the gate, if they may be in this call; otherwise null. No PIN or
// token is kept or logged.
async function gateEntry(socket, { appointmentId, userId, role, token, roomId, guestId, sessionToken, checks }) {
  const clean = sanitizePrecheck(checks);
  if (appointmentId) {
    const access = await canSocketAccessAppointment(socket, appointmentId, { userId, role, token });
    if (!access.allowed) return null;
    return {
      key: `appointment:${appointmentId}:${access.identity.userId}`,
      info: { kind: "appointment", appointmentId: String(appointmentId), appointmentKind: access.kind, role: callReportRole(access.identity.role), checks: clean },
    };
  }
  if (!DIRECT_ROOM_ID_PATTERN.test(String(roomId || "")) || !DIRECT_GUEST_ID_PATTERN.test(String(guestId || ""))) return null;
  const roomDoc = await DirectVideoRoom.findOne({ roomId });
  if (!roomDoc || roomDoc.status !== "active") return null;
  let pinRole;
  if (roomDoc.doctorPinEncrypted) {
    const session = sessionToken ? verifySessionToken(sessionToken) : null;
    if (!session || session.roomId !== roomId) return null;
    pinRole = session.role;
  }
  return { key: `direct:${roomId}:${guestId}`, info: { kind: "direct", roomId, guestId, role: pinRole, checks: clean } };
}

function logDirectRoom(event, { roomId, guestId, role, socketId, ...extra } = {}) {
  if (event === "joined") gateWatch.joined(`direct:${roomId}:${guestId}`);
  const resolvedRole = resolveDirectGuestRole(roomId, guestId, role);
  console.info(`[direct-room] ${event}`, { roomId, guestId, role: resolvedRole, socketId, ...extra });

  // Phase 3: persist the same event, fire-and-forget — this must never
  // block, slow down, or be able to fail the socket handler it was called
  // from. Every logDirectRoom() call site gets this for free, rather than
  // needing its own separate DirectRoomEvent.create() next to it.
  if (!DIRECT_ROOM_EVENTS_ENABLED || !roomId) return;
  let clientInfo = { device: "", browser: "", os: "" };
  try {
    const socket = socketId ? io.sockets.sockets.get(socketId) : null;
    const userAgent = socket?.handshake?.headers?.["user-agent"];
    if (userAgent) clientInfo = describeCallClient(userAgent);
  } catch {
    // Best-effort — a lookup failure here must never stop the event write.
  }
  DirectRoomEvent.create({
    roomId,
    guestId: guestId || "",
    role: resolvedRole,
    type: event,
    ...clientInfo,
    detail: Object.keys(extra).length ? extra : undefined,
  }).catch((err) => {
    console.warn("[direct-room] event persist failed:", err.message);
  });

  // Phase 4: alert triggers. Fire-and-forget — onEvent() never throws and
  // this call is never awaited, so it cannot slow down or affect the socket
  // handler that logged the event.
  directCallAlertEngine.onEvent(event, {
    roomId,
    extra,
    seatCount: directRoomRoles.get(roomId)?.seats.size,
  });
}

// The signaling server never interprets SDP — it only relays it between the
// two peers in a room. But it should still refuse to forward anything that
// isn't a well-formed session description: a malformed/oversized payload can
// only ever crash or spam the receiving peer, never help it. Socket.IO's
// default maxHttpBufferSize (1 MB) is the outer bound; a real offer/answer is
// a few KB, so this cap is generous while still closing off abuse.
const MAX_SDP_LENGTH = 100_000;
// Matches the id shapes makeOfferId() produces in VideoCall.jsx /
// DirectVideoCall.jsx (a crypto.randomUUID() or an "offer-<ts>-<rand>"
// fallback). `_` and `.` are also allowed so common id-library alphabets
// (e.g. nanoid) from any other first-party client pass through untouched —
// the purpose here is only to reject oversized / structured injection, not
// to enforce one exact format. Shared by the appointment and direct-room
// signaling relays.
const DIRECT_OFFER_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

function isValidSessionDescription(desc, expectedType) {
  return (
    !!desc &&
    typeof desc === "object" &&
    desc.type === expectedType &&
    typeof desc.sdp === "string" &&
    desc.sdp.length > 0 &&
    desc.sdp.length <= MAX_SDP_LENGTH
  );
}

// Returns a safe offerId to relay, or undefined if the peer sent none / sent
// something that isn't a plausible id. Undefined is deliberately preserved
// end to end so the receiving peer's stale-answer correlation still works.
function sanitizeOfferId(offerId) {
  return typeof offerId === "string" && DIRECT_OFFER_ID_PATTERN.test(offerId)
    ? offerId
    : undefined;
}

// Authenticate socket connections via HttpOnly cookies.
io.use(async (socket, next) => {
  const cookies = parseCookieHeader(socket.handshake.headers.cookie || "");
  const accessTokens = [cookies.userToken, cookies.doctorToken, cookies.adminToken].filter(Boolean);
  const refreshTokens = [cookies.userRefreshToken, cookies.doctorRefreshToken, cookies.adminRefreshToken].filter(Boolean);
  socket.authIdentities = [];
  for (const token of accessTokens) {
    const identity = await validateSocketAccessToken(token);
    if (identity) {
      socket.authIdentities.push(identity);
      if (!socket.userId) {
        socket.userId = identity.id;
        socket.userRole = identity.role;
        socket.userEmail = identity.email;
        socket.sessionId = identity.sid;
      }
    }
  }
  // Also accept auth tokens sent in the websocket handshake. Some clients
  // (mobile apps or SPA token-based flows) cannot rely on HttpOnly cookies
  // being present, so they may pass a Bearer token via `socket.auth.token`
  // or the `Authorization` header. Validate and merge those identities.
  try {
    const bearer = socket.handshake.headers.authorization?.startsWith("Bearer ")
      ? socket.handshake.headers.authorization.split(" ")[1]
      : null;
    const handshakeAccess = socket.handshake?.auth?.token || bearer;
    const handshakeRefresh = socket.handshake?.auth?.refreshToken || socket.handshake?.auth?.refresh;

    if (handshakeAccess) {
      const identity = await validateSocketAccessToken(handshakeAccess);
      if (identity) {
        const already = socket.authIdentities.some((i) => i.id === identity.id && i.role === identity.role);
        if (!already) socket.authIdentities.push(identity);
        if (!socket.userId) {
          socket.userId = identity.id;
          socket.userRole = identity.role;
          socket.userEmail = identity.email;
          socket.sessionId = identity.sid;
        }
      }
    }

    if (handshakeRefresh) {
      const identity = await validateSocketRefreshToken(handshakeRefresh);
      if (identity) {
        const already = socket.authIdentities.some((i) => i.id === identity.id && i.role === identity.role);
        if (!already) socket.authIdentities.push(identity);
        if (!socket.userId) {
          socket.userId = identity.id;
          socket.userRole = identity.role;
          socket.userEmail = identity.email;
          socket.sessionId = identity.sid;
        }
      }
    }
  } catch (err) {
    // Non-fatal — continue with any identities we already parsed from cookies.
  }
  for (const token of refreshTokens) {
    const identity = await validateSocketRefreshToken(token);
    if (!identity) continue;
    const alreadyAdded = socket.authIdentities.some((existing) =>
      existing.id === identity.id && existing.role === identity.role
    );
    if (!alreadyAdded) socket.authIdentities.push(identity);
    if (!socket.userId) {
      socket.userId = identity.id;
      socket.userRole = identity.role;
      socket.userEmail = identity.email;
      socket.sessionId = identity.sid;
    }
  }
  next();
});

// Exposed for controllers/directVideoRoomController.js's admin Calls/report
// endpoints (Phase 3.2-3.4), which need to read the live in-memory
// room/seat state and trigger the same admin actions the socket layer
// defines — same app.set() pattern already used for `io` above.
app.set("directRoomRoles", directRoomRoles);
app.set("directRoomSockets", directRoomSockets);
app.set("clearStuckDirectSeats", clearStuckDirectSeats);
app.set("forceEndDirectCall", forceEndDirectCall);
app.set("logDirectRoom", logDirectRoom);
app.set("resolveDirectGuestRole", resolveDirectGuestRole);
app.set("endDirectRoomSession", endDirectRoomSession);
app.set("recordExpectedDisconnectReason", (guestId, reason) => {
  directExpectedDisconnectReason.set(guestId, { reason, at: Date.now() });
});

io.on("connection", (socket) => {
  // The room the event being handled names (runs just before its handler), for
  // the not_in_room alert.
  socket.onAny((_event, payload) => {
    // Runs before the checks below, so it only ever keeps a well-formed id.
    const appointmentId = asObjectIdString(payload?.appointmentId);
    const roomId = appointmentId ? null : asRoomToken(payload?.roomId);
    socket.data.signalRoom = appointmentId ? { kind: "appointment", roomId: appointmentId } : roomId ? { kind: "direct", roomId } : null;
  });
  // Contain any handler error (null payload, DB failure, ...) to this socket.
  installSocketErrorGuard(socket);
  // Every event payload is checked before its handler runs: ids must be real id strings, chat fields strings of a sane size (utils/socketInputGuard.js).
  installSocketInputGuard(socket, {
    onJoinRefused: (s) => {
      logRoomMembership("join_requested", s.id);
      logRoomMembership("join_denied", s.id, "reason=invalid_appointment");
      logJoinRefused("appointment", s, "", "invalid_appointment", s.userRole, String(s.userId || s.id));
    },
  });

  // Liveness probe: clients ack-ping after a resume/wake to find out whether
  // their socket is really still connected to this server.
  socket.on("hc-ping", (...args) => {
    const ack = args[args.length - 1];
    if (typeof ack === "function") ack({ ok: true, t: Date.now() });
  });

  // Socket.IO restored socket.rooms/socket.data from a prior session within
  // connectionStateRecovery's window — see the join-appointment-room repair
  // below for why our own bookkeeping still needs to be rebuilt on top of it.
  if (socket.recovered) {
    console.info("[socket] connection state recovered", {
      socketId: socket.id,
      rooms: Array.from(socket.rooms),
    });
    // The library restores socket.rooms, but socketRooms was cleared on disconnect. Rebuild it now (not only when
    // the client re-emits join-appointment-room) so leave-appointment-room and every gated event work at once.
    rebuildAfterRecovery(socket, roomState);
  }

  socket.on("user-online", async ({ userId: requestedUserId, role: requestedRole, token } = {}) => {
    // See resolveSocketIdentity's comment for why this can't just trust
    // socket.authIdentities' connection-time snapshot when a specific role
    // is being requested.
    const identity = await resolveSocketIdentity(socket, {
      userId: requestedUserId,
      role: requestedRole,
      token,
    });

    if (!identity?.id || !identity?.role) return;

    const previousIdentity = socketUsers.get(socket.id);
    if (
      previousIdentity?.userId &&
      (previousIdentity.userId !== String(identity.id) || previousIdentity.role !== identity.role)
    ) {
      const previousSockets = onlineUsers.get(previousIdentity.userId);
      previousSockets?.delete(socket.id);
      if (previousSockets?.size === 0) onlineUsers.delete(previousIdentity.userId);
      if (previousIdentity.role === "doctor") socket.leave(`doctor_${previousIdentity.userId}`);
      if (previousIdentity.role === "user") socket.leave(`patient_${previousIdentity.userId}`);
      if (previousIdentity.role === "admin" || previousIdentity.role === "superadmin") socket.leave("admin_room");
    }

    socket.userId = String(identity.id);
    socket.userRole = identity.role;
    socket.userEmail = identity.email || socket.userEmail || "";
    socket.sessionId = identity.sid || socket.sessionId || "";

    const userId = String(identity.id);
    const role = identity.role;

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }

    onlineUsers.get(userId).add(socket.id);
    socketUsers.set(socket.id, { userId, role });

    if (role === "doctor") {
      socket.join(`doctor_${userId}`);
    }

    if (role === "user") {
      socket.join(`patient_${userId}`);
    }

    if (role === "admin" || role === "superadmin") {
      socket.join("admin_room");
    }

    if (role !== "admin") {
      io.emit("active-users-count", onlineUsers.size);
    }
  });

  // The Email page asks to hear about new mail. Only a verified admin or Super Admin joins the room;
  // anyone else gets "email-watch-denied" and nothing else happens.
  socket.on("email-watch", async ({ token } = {}) => {
    try {
      const identity =
        (await resolveSocketIdentity(socket, { role: "admin", token })) ||
        (await resolveSocketIdentity(socket, { role: "superadmin", token }));
      if (!emailEvents.canWatchEmail(identity)) {
        socket.emit("email-watch-denied");
        return;
      }
      socket.join(emailEvents.EMAIL_ROOM);
      socket.emit("email-watching");
    } catch (err) {
      socket.emit("email-watch-denied");
    }
  });

  // The admin dashboard asks to hear "new patient registered". Only a verified admin or Super Admin joins the room;
  // anyone else gets "admin-alerts-denied" and nothing else happens.
  socket.on("admin-alerts-watch", async ({ token } = {}) => {
    try {
      const identity =
        (await resolveSocketIdentity(socket, { role: "admin", token })) ||
        (await resolveSocketIdentity(socket, { role: "superadmin", token }));
      if (!adminAlertEvents.canWatchAdminAlerts(identity)) {
        socket.emit("admin-alerts-denied");
        return;
      }
      socket.join(adminAlertEvents.ADMIN_ALERTS_ROOM);
      socket.emit("admin-alerts-watching");
    } catch (err) {
      socket.emit("admin-alerts-denied");
    }
  });

  socket.on("join-appointment-room", async ({ appointmentId, userId, role, token, capabilities, clientInfo } = {}, ack) => {
    // Tells a client that passed a callback when its signaling will be accepted
    // (or that it will not be). Older clients send none.
    const answerJoin = (ok, reason) => {
      if (typeof ack === "function") ack(ok ? { ok: true } : { ok: false, reason });
      if (!ok) {
        logRoomMembership("join_denied", socket.id, `reason=${reason}`);
        logJoinRefused("appointment", socket, String(appointmentId || ""), reason, role, String(userId || socket.userId || socket.id));
      }
    };
    logRoomMembership("join_requested", socket.id);
    if (!appointmentId) {
      answerJoin(false, "invalid_appointment");
      socket.emit("room-access-denied", { msg: "No appointment was specified.", reason: "invalid_appointment" });
      return;
    }

    const room = appointmentRoomName(appointmentId);
    const access = await canSocketAccessAppointment(socket, appointmentId, { userId, role, token });

    if (!access.allowed) {
      answerJoin(false, normalizeDenyReason(access.reason));
      socket.emit("room-access-denied", {
        msg: deniedMessage(access.reason, access.identity?.role),
        reason: normalizeDenyReason(access.reason),
        // A participant who was offline when the call was completed or cancelled
        // missed "appointment-updated": say which it was, so the client can show
        // the same ending. Optional; older clients ignore it. Never sent to others.
        ...(access.participant && access.reason === "appointment_ended"
          ? { appointmentStatus: String(access.appointment.status).toLowerCase() }
          : {}),
      });
      console.warn("[socket] appointment room access denied", {
        socketId: socket.id,
        appointment: maskRoomId(String(appointmentId)),
        reason: access.reason,
        userId: access.identity?.userId || socket.userId || null,
        role: access.identity?.role || socket.userRole || null,
      });
      // Only for a report that already exists and a known participant: a refused
      // stranger must never be able to create (or write to) a report.
      if (access.identity && ["server_error", "appointment_ended"].includes(normalizeDenyReason(access.reason))) {
        callReportRecorder.onJoinDenied({
          appointmentId: String(appointmentId),
          role: callReportRole(access.identity.role),
          reason: normalizeDenyReason(access.reason),
        });
      }
      return;
    }

    // Admin call report: where this participant joined from. Declared by the
    // client, reconciled with the User-Agent the server observed (see
    // utils/clientDescriptor.js) - informational only.
    const recordJoinForReport = () => {
      try {
        const userAgent = socket.handshake?.headers?.["user-agent"];
        // A client that declares nothing but is not a browser (the installed app):
        // use what it told the API moments ago.
        const declared =
          clientInfo ?? (observeUserAgent(userAgent).kind !== "browser" ? appClientMemory.recall(access.identity.userId) : undefined);
        const client = describeJoinClient({ declared, userAgent });
        client.label = describeClientLabel(client);
        if (appointmentCallWatchers.has(String(appointmentId))) socket.emit("call-monitoring-active", true);
        callReportRecorder.onJoin({
          appointmentId: String(appointmentId),
          kind: access.kind,
          role: callReportRole(access.identity.role),
          userId: access.identity.userId,
          client,
          maskedIp: resolveMaskedIp(socket),
        });
        void reportConnectionNetwork(socket, {
          kind: "appointment",
          appointmentId,
          role: callReportRole(access.identity.role),
          userId: access.identity.userId,
        });
      } catch (err) {
        console.warn("[call-report] join not recorded:", err.message);
      }
    };

    // Recorded on every (re)join, including the already-in-room / recovered
    // branch below — a client that stops announcing (an older build) reads
    // as supporting nothing, never as inheriting a stale value.
    socketCapabilities.set(socket.id, sanitizeCapabilities(capabilities));

    // Socket.IO may report this socket as already in the room in two
    // distinct cases: (a) a genuine duplicate emit on the same live
    // connection (e.g. an effect re-run), or (b) a connection recovered via
    // Socket.IO's connectionStateRecovery after a brief disconnect (a
    // network blip, or a Wi-Fi <-> mobile data switch) — the library
    // restores `socket.rooms` for these automatically, but our own
    // bookkeeping (`socketRooms`, keyed by socket.id) is cleared
    // unconditionally in the "disconnect" handler below and is NOT restored
    // by the library, since it lives outside `socket.data`. Every
    // signaling/chat event downstream is gated on isSocketInAppointmentRoom(),
    // which checks `socketRooms` — so without repairing it here, a recovered
    // socket looks connected and "in the room" while every
    // video-offer/answer/ice-candidate and chat message is silently dropped.
    // Repair it unconditionally in both cases before returning.
    if (socket.rooms.has(room)) {
      if (leaveOtherAppointmentRooms(socket, appointmentId, roomState).length) {
        logRoomMembership("left", socket.id, "how=switched_call");
      }
      socketRooms.set(socket.id, appointmentId);
      // Before any event below, so the client has it when "peer-joined" arrives.
      answerJoin(true);
      logRoomMembership("joined", socket.id, "how=rejoin");
      appointmentLeaveTimers.cancel(appointmentLeaveKey(appointmentId, access.identity.userId));
      recordJoinForReport();

      // This same user's socket just came back from a drop — tell whoever's
      // waiting they're no longer gone. See the "disconnect" handler above.
      if (appointmentPresenceDown.clearDown(appointmentId, access.identity.userId)) {
        socket.to(room).emit("peer-socket-up", withAppointmentId(appointmentId));
      }

      const existing = io.sockets.adapter.rooms.get(room);
      const peerPresent = hasOtherUserInRoom(existing, access.identity.userId);
      const wasActivated = roomActivated.has(appointmentId);
      if (peerPresent) roomActivated.set(appointmentId, Date.now());

      // peerCapabilities = the OTHER participant's capabilities, from the
      // receiver's point of view: the room gets the joiner's, the joiner gets
      // the peer's (null when nobody else is present).
      socket.to(room).emit("peer-joined", {
        appointmentId: String(appointmentId),
        resumedCall: wasActivated,
        peerCapabilities: socketCapabilities.get(socket.id),
      });
      if (peerPresent) {
        socket.emit("peer-joined", {
          appointmentId: String(appointmentId),
          resumedCall: wasActivated,
          peerCapabilities: getPeerCapabilities(existing, access.identity.userId),
        });
      }
      return;
    }

    const existing = io.sockets.adapter.rooms.get(room);
    const currentSize = existing ? existing.size : 0;

    const socketUserId = access.identity.userId;

    // Seat limit: max 2 unique users (not 2 raw sockets). This avoids false
    // denials during reconnects / duplicate tabs from the same participant.
    const existingSocketIds = existing ? Array.from(existing) : [];
    const uniqueUsersInRoom = new Set();

    for (const sid of existingSocketIds) {
      const peerSocket = io.sockets.sockets.get(sid);
      if (!peerSocket) continue;
      const peerIdentity = getSocketIdentity(peerSocket);
      if (peerIdentity?.userId) uniqueUsersInRoom.add(String(peerIdentity.userId));
    }

    const alreadyInRoom = uniqueUsersInRoom.has(String(socketUserId));

    // If this user already has a socket in the room, evict the old one.
    // This prevents SDP corruption from duplicate sessions (same user,
    // multiple tabs / refresh race) while still allowing reconnection.
    // Evict the old socket for this user so the peer re-establishes
    // signaling with the new socket. Without this, the peer's PC stays
    // connected to the stale socket and the new session cannot negotiate.
    // We deliberately do NOT emit participant-left here — the peer's
    // connection stays up until the evicted tab closes its PC (triggered
    // by duplicate-session), at which point natural ICE disconnection
    // detection fires ice-restart to the new socket.
    if (alreadyInRoom && currentSize > 0) {
      for (const sid of existingSocketIds) {
        if (sid === socket.id) continue;
        const peerSocket = io.sockets.sockets.get(sid);
        if (!peerSocket) continue;
        const peerIdentity = getSocketIdentity(peerSocket);
        if (peerIdentity?.userId === String(socketUserId)) {
          peerSocket.leave(room);
          socketRooms.delete(sid);
          peerSocket.emit("duplicate-session", { msg: "Another consultation session was started elsewhere." });
          logRoomMembership("evicted", sid, `why=duplicate_session by=${socket.id}`);
          break;
        }
      }
    }

    if (uniqueUsersInRoom.size >= 2 && !alreadyInRoom) {
      answerJoin(false, "room_full");
      socket.emit("room-access-denied", { msg: "This call room is full.", reason: "room_full" });
      return;
    }

    // One call at a time: leave any earlier appointment room, so its events (a late participant-left, ICE, ...)
    // can never reach this call.
    if (leaveOtherAppointmentRooms(socket, appointmentId, roomState).length) {
      logRoomMembership("left", socket.id, "how=switched_call");
    }
    socket.join(room);
    socketRooms.set(socket.id, appointmentId);
    answerJoin(true);
    logRoomMembership("joined", socket.id, "how=new");
    appointmentLeaveTimers.cancel(appointmentLeaveKey(appointmentId, socketUserId));
    gateWatch.joined(`appointment:${appointmentId}:${access.identity.userId}`);
    recordJoinForReport();
    alertAppointmentJoined(appointmentId, String(userId || socket.userId || socket.id));

    if (appointmentPresenceDown.clearDown(appointmentId, socketUserId)) {
      socket.to(room).emit("peer-socket-up", withAppointmentId(appointmentId));
    }

    ChatMessage.find({ appointmentId })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean()
      .then((storedMessages) => {
        const history = storedMessages.map((message) => ({
          appointmentId: String(message.appointmentId),
          senderId: message.senderId,
          senderName: message.senderName,
          senderRole: message.senderRole,
          text: decryptChatText(message),
          fileUrl: uploadAccessPath(message.fileUrl),
          fileName: message.fileName || null,
          fileType: message.fileType || null,
          createdAt: message.createdAt,
        }));
        socket.emit("appointment-chat-history", { appointmentId, messages: history });
      })
      .catch((err) => console.error("chat history load error:", err));

    // Distinguish "resuming an already-active call" (peer should renegotiate
    // quickly) from "first time these two are meeting in this room" (a normal
    // handshake may still be in progress and must not be perturbed). Must be
    // based on a REAL other user, not the raw pre-eviction currentSize — a
    // refreshing participant's own not-yet-disconnected stale socket is
    // still counted in currentSize at this point, which previously made a
    // solo rejoin look like "peer already here" and short-circuited the
    // reconnect-stall timeout on the frontend down to 8s instead of 20s.
    const peerPresent = Array.from(uniqueUsersInRoom).some(
      (id) => id !== String(socketUserId),
    );
    const wasActivated = roomActivated.has(appointmentId);
    if (peerPresent) roomActivated.set(appointmentId, Date.now());

    socket.to(room).emit("peer-joined", {
      appointmentId: String(appointmentId),
      resumedCall: wasActivated,
      peerCapabilities: socketCapabilities.get(socket.id),
    });
    if (peerPresent) {
      socket.emit("peer-joined", {
        appointmentId: String(appointmentId),
        resumedCall: wasActivated,
        peerCapabilities: getPeerCapabilities(
          io.sockets.adapter.rooms.get(room),
          socketUserId,
        ),
      });
    }
  });

  // Waiting at the pre-call camera/mic gate ("held"), or leaving it without
  // joining ("left"). Chained so a "left" never overtakes its "held".
  socket.on("call-gate", (payload = {}) => {
    if (!callGateLimiter.allow(socket.id)) return;
    const previous = socket.data.gate || Promise.resolve(null);
    socket.data.gate = previous
      .then(async (key) => {
        if (payload?.state === "left") {
          if (key) gateWatch.left(key);
          return null;
        }
        if (payload?.state !== "held") return key;
        const entry = await gateEntry(socket, payload);
        if (!entry) return key;
        gateWatch.held(entry.key, socket.id, entry.info);
        return entry.key;
      })
      .catch((err) => {
        console.warn("[call-gate] not recorded:", err.message);
        return null;
      });
  });
  socket.on("disconnect", () => {
    socket.data.gate?.then(() => gateWatch.disconnected(socket.id));
  });

  socket.on("leave-appointment-room", ({ appointmentId }) => {
    if (!appointmentId) return;
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return;

    callReportRecorder.onLeft({
      appointmentId: String(appointmentId),
      role: callReportRole(socketUsers.get(socket.id)?.role || socket.userRole),
      how: "explicit",
    });
    directCallAlertEngine.appointmentWaitOver(String(appointmentId));
    leaveAppointmentRoom(socket, appointmentId, roomState);
    logRoomMembership("left", socket.id, "how=explicit");
  });

  socket.on(
    "appointment-message",
    async ({
      appointmentId,
      senderId,
      text,
      fileUrl,
      fileName,
      fileType,
    }) => {
      if (!appointmentId || (!text && !fileUrl)) return;
      if (!isSocketInAppointmentRoom(socket, appointmentId)) return;
      if (!chatMessageLimiter.allow(socket.id)) return;

      const liveIdentity = socketUsers.get(socket.id);
      const senderRole = liveIdentity?.role || socket.userRole || "user";
      const senderUserId = liveIdentity?.userId || socket.userId || senderId;
      // The name shown next to a message is the signed-in person's own name, read here, never what the browser says it is.
      const senderName = await resolveChatSenderName(socket, senderRole, senderUserId);
      const encrypted = encryptChatText(text || "");
      const hour = new Date().getHours();
      const fileKey = fileUrl ? keyFromStoredValue(fileUrl) : "";

      ChatMessage.create({
        appointmentId,
        senderId: String(senderUserId || senderId || ""),
        senderName: senderName || "",
        senderRole: senderRole === "doctor" ? "doctor" : "user",
        ...encrypted,
        fileUrl: fileKey,
        fileName: fileName || "",
        fileType: fileType || "",
        deliveredAt: new Date(),
      })
        .then((message) => recordActivity(
          { user: { id: senderUserId, role: senderRole }, headers: socket.handshake.headers, socket },
          {
            action: "CHAT_MESSAGE_DELIVERED",
            resource: "ChatMessage",
            resourceId: message._id,
            patientId: null,
            details: { appointmentId, hasAttachment: Boolean(fileKey), encrypted: true, keyVersion: encrypted.keyVersion },
          }
        ))
        .catch((err) => console.error("chat message persist error:", err));

      if (hour < 6 || hour >= 22) {
        recordSecurityEvent(
          { user: { id: senderUserId, role: senderRole }, headers: socket.handshake.headers, socket },
          {
            type: "phi_after_hours",
            severity: "medium",
            title: "Clinical chat message sent outside normal hours",
            resource: "ChatMessage",
            resourceId: appointmentId,
            metadata: { appointmentId, hour },
          }
        );
      }

      io.to(`appointment_${appointmentId}`).emit(
        "appointment-message",
        {
          appointmentId,
          senderId: String(senderUserId || senderId || ""),
          senderName,
          text: text || "",
          fileUrl: uploadAccessPath(fileKey),
          fileName: fileName || null,
          fileType: fileType || null,
          createdAt: new Date().toISOString(),
        }
      );
    }
  );

  socket.on("video-telemetry", async ({ appointmentId, event, role, timestamp, details } = {}) => {
    if (!appointmentId || !event) return;
    if (!telemetryLimiter.allow(socket.id)) return;

    const access = await canSocketAccessAppointment(socket, appointmentId);
    if (!access.allowed) return;

    console.info("[video-telemetry]", {
      appointmentId,
      event: String(event).slice(0, 80),
      role: role || access.identity?.role || socket.userRole || "",
      userId: access.identity?.userId || socket.userId || "",
      timestamp: timestamp || new Date().toISOString(),
      details: details && typeof details === "object" ? details : {},
    });
  });

  socket.on("video-offer", ({ appointmentId, offer, offerId }) => {
    if (!appointmentId || !offer) return rejectSignal(socket, "video-offer", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "video-offer", "not_in_room");
    // Refuse to relay anything that isn't a well-formed offer (malformed /
    // oversized SDP can only crash or spam the peer). Checked before the rate
    // limiter so junk payloads don't burn a legitimate participant's budget —
    // mirrors the direct-room relay.
    if (!isValidSessionDescription(offer, "offer")) return rejectSignal(socket, "video-offer", "invalid_payload");
    if (!videoSdpLimiter.allow(socket.id)) return rejectSignal(socket, "video-offer", "rate_limited");

    // offerId is opaque to the server — sanitized (any non-plausible value
    // becomes undefined) and relayed so the two peers can correlate an answer
    // back to the offer it's meant for (see VideoCall.jsx handleAnswer).
    socket
      .to(appointmentRoomName(appointmentId))
      .emit("video-offer", { appointmentId: String(appointmentId), offer, offerId: sanitizeOfferId(offerId) });
  });

  socket.on("video-answer", ({ appointmentId, answer, offerId }) => {
    if (!appointmentId || !answer) return rejectSignal(socket, "video-answer", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "video-answer", "not_in_room");
    if (!isValidSessionDescription(answer, "answer")) return rejectSignal(socket, "video-answer", "invalid_payload");
    if (!videoSdpLimiter.allow(socket.id)) return rejectSignal(socket, "video-answer", "rate_limited");

    socket
      .to(appointmentRoomName(appointmentId))
      .emit("video-answer", { appointmentId: String(appointmentId), answer, offerId: sanitizeOfferId(offerId) });
  });

  socket.on("ice-candidate", ({ appointmentId, candidate }) => {
    if (!appointmentId || !candidate) return rejectSignal(socket, "ice-candidate", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "ice-candidate", "not_in_room");
    if (!iceCandidateLimiter.allow(socket.id)) return rejectSignal(socket, "ice-candidate", "rate_limited");

    socket
      .to(appointmentRoomName(appointmentId))
      .emit("ice-candidate", { appointmentId: String(appointmentId), candidate });
  });

  socket.on("ice-restart-request", ({ appointmentId }) => {
    if (!appointmentId) return rejectSignal(socket, "ice-restart-request", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "ice-restart-request", "not_in_room");
    if (!iceRestartLimiter.allow(socket.id)) return rejectSignal(socket, "ice-restart-request", "rate_limited");

    socket
      .to(appointmentRoomName(appointmentId))
      .emit("ice-restart-request", withAppointmentId(appointmentId));
  });

  // Native mobile stops producing frames entirely when a video track's
  // `enabled` is set to false (unlike browsers, which keep sending black
  // frames per spec), so the peer can't tell "camera off" from "frozen"
  // by inspecting the media alone — the mobile client explicitly signals
  // it. Relayed the same way as the other simple call-signaling events.
  // The participant's own RTCPeerConnection reached "connected" (the server
  // alone cannot tell "both in the room" from "media actually flowing").
  socket.on("call-connected", ({ appointmentId } = {}) => {
    if (!appointmentId) return rejectSignal(socket, "call-connected", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "call-connected", "not_in_room");
    if (!callConnectedLimiter.allow(socket.id)) return undefined;
    directCallAlertEngine.appointmentConnected(String(appointmentId));
    callReportRecorder.onConnected({
      appointmentId: String(appointmentId),
      role: callReportRole(socketUsers.get(socket.id)?.role || socket.userRole),
    });
    return undefined;
  });

  // Quality sample from a participant (admin call report). The recorder
  // validates and range-checks every field (unknown fields are ignored); the
  // sanitised sample is relayed live only to admins watching this call.
  socket.on("call-stats", (payload = {}) => {
    const appointmentId = payload && payload.appointmentId;
    if (!appointmentId) return rejectSignal(socket, "call-stats", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "call-stats", "not_in_room");
    if (!callStatsLimiter.allow(socket.id)) return undefined;
    const id = String(appointmentId);
    const role = callReportRole(socketUsers.get(socket.id)?.role || socket.userRole);
    const sample = callReportRecorder.onStats({ appointmentId: id, role, sample: payload, final: payload.final === true });
    const watchers = appointmentCallWatchers.get(id);
    if (sample && watchers && watchers.size > 0) {
      io.to(callMonitorRoomName(id)).emit("call-live-stats", { appointmentId: id, role, at: Date.now(), ...sample });
    }
    return undefined;
  });

  // A recovery step (retry tapped, ICE restart, rebuild, failure) for the report.
  socket.on("call-event", ({ appointmentId, type, reason, checks, media } = {}) => {
    if (!appointmentId) return rejectSignal(socket, "call-event", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "call-event", "not_in_room");
    if (!callEventLimiter.allow(socket.id)) return undefined;
    callReportRecorder.onClientEvent({
      appointmentId: String(appointmentId),
      role: callReportRole(socketUsers.get(socket.id)?.role || socket.userRole),
      type,
      reason,
      checks,
      media,
    });
    return undefined;
  });

  // Admin-only live watch. Anyone else is ignored silently: no error, no
  // security event - the report endpoints are the audited surface.
  socket.on("admin-watch-call", ({ appointmentId } = {}) => {
    if (!isAdminSocket(socket) || !appointmentId) return;
    if (!callWatchLimiter.allow(socket.id)) return;
    const id = String(appointmentId);
    if (!/^[a-f0-9]{24}$/i.test(id)) return;
    let watchers = appointmentCallWatchers.get(id);
    if (!watchers) {
      watchers = new Set();
      appointmentCallWatchers.set(id, watchers);
    }
    const wasEmpty = watchers.size === 0;
    watchers.add(socket.id);
    socket.join(callMonitorRoomName(id));
    if (wasEmpty) io.to(appointmentRoomName(id)).emit("call-monitoring-active", true);
  });

  const stopWatchingCall = (id) => {
    const watchers = appointmentCallWatchers.get(id);
    if (!watchers || !watchers.has(socket.id)) return;
    watchers.delete(socket.id);
    socket.leave(callMonitorRoomName(id));
    if (watchers.size === 0) {
      appointmentCallWatchers.delete(id);
      io.to(appointmentRoomName(id)).emit("call-monitoring-active", false);
    }
  };

  socket.on("admin-unwatch-call", ({ appointmentId } = {}) => {
    if (appointmentId) stopWatchingCall(String(appointmentId));
  });

  socket.on("disconnect", () => {
    for (const id of [...appointmentCallWatchers.keys()]) stopWatchingCall(id);
  });

  // "stopped" (camera health): off because it broke, not by choice.
  socket.on("camera-state", ({ appointmentId, isCamOff, stopped, videoPaused }) => {
    if (!appointmentId) return rejectSignal(socket, "camera-state", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "camera-state", "not_in_room");
    if (!cameraStateLimiter.allow(socket.id)) return rejectSignal(socket, "camera-state", "rate_limited");

    const room = socket.to(appointmentRoomName(appointmentId));
    if (stopped || videoPaused) {
      const why = { ...(stopped ? { stopped: true } : {}), ...(videoPaused ? { videoPaused: true } : {}) };
      room.emit("camera-state", { appointmentId: String(appointmentId), isCamOff: true, ...why });
    } else room.emit("camera-state", { appointmentId: String(appointmentId), isCamOff: Boolean(isCamOff) });
  });

  // Mic + camera state with the reason, for the in-call permission help
  // (client flag VITE_RTC_INCALL_PERMISSION_HELP). "Off" is the person's own
  // choice; "blocked" means there is no device access (permission, busy, missing).
  // Additive: clients that never emit or listen for it are unaffected.
  socket.on("media-state", ({ appointmentId, isMicOff, isCamOff, micBlocked, cameraBlocked } = {}) => {
    if (!appointmentId) return rejectSignal(socket, "media-state", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "media-state", "not_in_room");
    if (!mediaStateLimiter.allow(socket.id)) return rejectSignal(socket, "media-state", "rate_limited");
    socket.to(appointmentRoomName(appointmentId)).emit("media-state", {
      appointmentId: String(appointmentId),
      isMicOff: Boolean(isMicOff || micBlocked),
      isCamOff: Boolean(isCamOff || cameraBlocked),
      ...(micBlocked ? { micBlocked: true } : {}),
      ...(cameraBlocked ? { cameraBlocked: true } : {}),
    });
  });

  // Live transcript: "which language I read" and live captions, relayed to the other person in the call room. Ignored unless
  // TRANSCRIPTION_ENABLED=true. See utils/speech/captionRelay.js for every rule (and the promise that no payload is ever logged).
  socket.on("lang-changed", (payload) => captionHandlers.onLangChanged(socket, payload));
  socket.on("lang-request", (payload) => captionHandlers.onLangRequest(socket, payload));
  socket.on("caption", (payload) => captionHandlers.onCaption(socket, payload));
  socket.on("caption-ack", (payload) => captionHandlers.onCaptionAck(socket, payload));
  socket.on("tr-status", (payload) => captionHandlers.onStatus(socket, payload));
  socket.on("tr-consent", (payload) => captionHandlers.onConsent(socket, payload));

  // Asks the other participant to tear down and rebuild its own
  // RTCPeerConnection. In an appointment call the patient is the sole offerer,
  // so when the doctor rebuilds its pc the patient's old pc would later get an
  // answer carrying a NEW DTLS fingerprint it cannot apply (video stays
  // blank) — the doctor emits this first so the patient rebuilds too and
  // sends a fresh offer. Pure relay, no payload: clients that don't know this
  // event simply ignore it, and the requester falls back to rebuilding alone
  // after its own timeout.
  socket.on("request-peer-rebuild", ({ appointmentId } = {}) => {
    if (!appointmentId) return rejectSignal(socket, "request-peer-rebuild", "invalid_payload");
    if (!isSocketInAppointmentRoom(socket, appointmentId)) return rejectSignal(socket, "request-peer-rebuild", "not_in_room");
    if (!peerRebuildRequestLimiter.allow(socket.id)) return rejectSignal(socket, "request-peer-rebuild", "rate_limited");

    socket
      .to(appointmentRoomName(appointmentId))
      .emit("request-peer-rebuild", withAppointmentId(appointmentId));
  });

  socket.on("disconnect", (reason) => {
    // Notify the peer only after a short grace period. Mobile browsers can
    // briefly reconnect sockets during app/background or transport changes.
    const appointmentId = socketRooms.get(socket.id);
    if (appointmentId) {
      const liveIdentity = socketUsers.get(socket.id);
      const disconnectedUserId = liveIdentity?.userId || socket.userId || "";
      const appointmentRoom = `appointment_${appointmentId}`;
      const reportRole = callReportRole(liveIdentity?.role || socket.userRole);
      callReportRecorder.onDrop({ appointmentId: String(appointmentId), role: reportRole, reason });
      directCallAlertEngine.appointmentWaitOver(String(appointmentId));

      // Immediate, pre-grace-period signal: tell whoever's left in the room
      // that the OTHER side just dropped, so they can show "waiting for the
      // other person to reconnect" instead of treating it as their own
      // connection trouble. A no-op send if nobody else is left. See
      // join-appointment-room below for where this gets resolved (peer-socket-up)
      // or the setTimeout below for where it times out (participant-left).
      // Neither signal when it is this server going away (restart / deploy):
      // media is peer-to-peer or relayed and carries on, and both clients rejoin.
      const serverClosing = isServerShutdownDisconnect(reason);
      if (disconnectedUserId && !serverClosing) {
        io.to(appointmentRoom).emit("peer-socket-down", withAppointmentId(appointmentId));
        appointmentPresenceDown.markDown(appointmentId, disconnectedUserId);
      }

      if (!serverClosing) appointmentLeaveTimers.schedule(appointmentLeaveKey(appointmentId, disconnectedUserId), SOCKET_LEAVE_GRACE_MS, () => {
        const sameUserStillInRoom = Array.from(socketRooms.entries()).some(([sid, roomAppointmentId]) => {
          if (String(roomAppointmentId) !== String(appointmentId)) return false;
          const peerSocket = io.sockets.sockets.get(sid);
          if (!peerSocket) return false;
          const peerIdentity = socketUsers.get(sid);
          const peerUserId = peerIdentity?.userId || peerSocket.userId || "";
          return disconnectedUserId && String(peerUserId) === String(disconnectedUserId);
        });

        // The grace period is over either way - this user is no longer merely
        // "dropped": they either rejoined (already cleared) or are declared gone.
        appointmentPresenceDown.clearDown(appointmentId, disconnectedUserId);

        if (!sameUserStillInRoom) {
          callReportRecorder.onLeft({ appointmentId: String(appointmentId), role: reportRole, how: "grace_expired" });
          io.to(appointmentRoom).emit("participant-left", withAppointmentId(appointmentId, { reason: LEFT_REASONS.GRACE_EXPIRED }));
          if (io.sockets.adapter.rooms.has(appointmentRoom)) {
            directCallAlertEngine.droppedOut({ kind: "appointment", roomId: String(appointmentId) });
          }
          // Deliberately NOT clearing roomActivated here: this path also
          // fires when both participants drop at once (e.g. a shared
          // network outage) and later both reconnect — clearing it would
          // make that reconnect look like a first join instead of a resume,
          // costing the doctor the fast requestPeerIceRestart() nudge in
          // favor of the ~20-25s passive watchdog. roomActivated is only
          // cleared on a real, intentional departure — see the explicit
          // leave-appointment-room handler above, which already does this.
        }
      });

      socketRooms.delete(socket.id);
      logRoomMembership("left", socket.id, "how=disconnect");
    }

    socketUsers.delete(socket.id);
    socketCapabilities.delete(socket.id);

    for (const [userId, socketSet] of onlineUsers.entries()) {
      if (socketSet.has(socket.id)) {
        socketSet.delete(socket.id);
        if (socketSet.size === 0) onlineUsers.delete(userId);
        break;
      }
    }

    io.emit("active-users-count", onlineUsers.size);

    // Drop this socket's rate-limit bucket entries so SOCKET_LIMITERS' maps
    // don't grow forever across the server's lifetime as sockets churn.
    SOCKET_LIMITERS.forEach((limiter) => limiter.dispose(socket.id));

  });

  // ── Direct Video Room events (ad-hoc, link-based, guest access) ────────────
  // Kept fully separate from the appointment-room events above and from the
  // platform auth system: independent event names, independent in-memory
  // tracking, independent DB model, no identity/login requirement at all.

  // PIN rooms only (roomDoc.doctorPinEncrypted set) — the very first step of
  // joining, before join-direct-room. Verifies a submitted PIN, decides the
  // role (whichever PIN matched), and either grants a fresh session,
  // silently re-issues a token for the SAME device reclaiming its own
  // session, or reports a conflict for the client to offer a takeover.
  socket.on("verify-direct-pin", async ({ roomId, pin, guestId } = {}) => {
    if (!roomId || typeof roomId !== "string" || !DIRECT_ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("direct-pin-error", { msg: "This meeting link is invalid." });
      return;
    }
    if (!guestId || typeof guestId !== "string" || !DIRECT_GUEST_ID_PATTERN.test(guestId)) {
      socket.emit("direct-pin-error", { msg: "Could not verify — please reload and try again." });
      return;
    }
    if (!directPinVerifyLimiter.allow(socket.id)) {
      socket.emit("direct-pin-error", { msg: "Please slow down and try again in a moment." });
      return;
    }

    const ip = getSocketClientIp(socket);
    if (isPinAttemptBlocked({ ip, roomId })) {
      socket.emit("direct-pin-error", {
        msg: "Too many attempts. Please wait a few minutes and try again.",
        blocked: true,
      });
      return;
    }

    let roomDoc;
    try {
      roomDoc = await DirectVideoRoom.findOne({ roomId });
    } catch (err) {
      console.error("[direct-room] pin lookup error:", err.message);
      socket.emit("direct-pin-error", { code: "server_error", msg: "Could not verify this meeting. Please try again." });
      return;
    }
    if (!roomDoc || !roomDoc.doctorPinEncrypted) {
      socket.emit("direct-pin-error", { msg: "This meeting link is invalid." });
      return;
    }
    if (roomDoc.status !== "active" || (roomDoc.expiresAt && roomDoc.expiresAt.getTime() <= Date.now())) {
      socket.emit("direct-pin-error", {
        msg: roomDoc.status === "closed" ? "This meeting has ended." : "This meeting link has expired.",
      });
      return;
    }

    const submitted = String(pin || "").trim();
    const doctorPin = decryptPin(roomDoc.doctorPinEncrypted);
    const patientPin = decryptPin(roomDoc.patientPinEncrypted);
    const role = submitted && submitted === doctorPin ? "doctor" : submitted && submitted === patientPin ? "patient" : null;

    if (!role) {
      const { roomBlockJustTripped } = recordWrongPinAttempt({ ip, roomId });
      if (roomBlockJustTripped) {
        directCallAlertEngine.raise("pin_brute_force", {
          roomId,
          doctorName: roomDoc.doctorName,
          message: "Repeated wrong PIN attempts — this room's PIN entry is temporarily blocked.",
          detail: {},
        });
      }
      socket.emit("direct-pin-error", { msg: "Incorrect PIN. Please check and try again." });
      return;
    }

    const sessionField = role === "doctor" ? "doctorSession" : "patientSession";
    const existing = roomDoc[sessionField];

    // Same device reclaiming its own session (e.g. cleared localStorage but
    // still typed the right PIN) — re-issue a token for the SAME session
    // rather than treating it as a conflict with itself.
    if (existing?.sessionId && existing.guestId === guestId) {
      socket.emit("direct-pin-ok", { role, sessionToken: signSessionToken({ roomId, role, sessionId: existing.sessionId }) });
      return;
    }

    // Slot held by a different device — surface a conflict; the client asks
    // the user to confirm before anything is actually taken over.
    if (existing?.sessionId) {
      socket.emit("direct-pin-conflict", { role });
      return;
    }

    // Slot free — grant it outright.
    const sessionId = randomUUID();
    roomDoc[sessionField] = { sessionId, guestId, startedAt: new Date() };
    try {
      await roomDoc.save();
    } catch (err) {
      console.error("[direct-room] pin session save error:", err.message);
      socket.emit("direct-pin-error", { code: "server_error", msg: "Could not verify this meeting. Please try again." });
      return;
    }
    socket.emit("direct-pin-ok", { role, sessionToken: signSessionToken({ roomId, role, sessionId }) });
  });

  // PIN rooms only — user-confirmed takeover after a direct-pin-conflict.
  // Requires the PIN again (not just a click) so a takeover can't be
  // triggered by anything other than someone who actually knows it.
  socket.on("direct-session-takeover", async ({ roomId, pin, guestId, role } = {}) => {
    if (!roomId || typeof roomId !== "string" || !DIRECT_ROOM_ID_PATTERN.test(roomId)) {
      socket.emit("direct-pin-error", { msg: "This meeting link is invalid." });
      return;
    }
    if (!guestId || typeof guestId !== "string" || !DIRECT_GUEST_ID_PATTERN.test(guestId)) {
      socket.emit("direct-pin-error", { msg: "Could not verify — please reload and try again." });
      return;
    }
    if (role !== "doctor" && role !== "patient") {
      socket.emit("direct-pin-error", { msg: "Could not verify — please reload and try again." });
      return;
    }
    if (!directPinVerifyLimiter.allow(socket.id)) {
      socket.emit("direct-pin-error", { msg: "Please slow down and try again in a moment." });
      return;
    }

    const ip = getSocketClientIp(socket);
    if (isPinAttemptBlocked({ ip, roomId })) {
      socket.emit("direct-pin-error", {
        msg: "Too many attempts. Please wait a few minutes and try again.",
        blocked: true,
      });
      return;
    }

    let roomDoc;
    try {
      roomDoc = await DirectVideoRoom.findOne({ roomId });
    } catch (err) {
      console.error("[direct-room] takeover lookup error:", err.message);
      socket.emit("direct-pin-error", { code: "server_error", msg: "Could not verify this meeting. Please try again." });
      return;
    }
    if (!roomDoc || !roomDoc.doctorPinEncrypted || roomDoc.status !== "active") {
      socket.emit("direct-pin-error", { msg: "This meeting link is invalid." });
      return;
    }

    const submitted = String(pin || "").trim();
    const expectedPin = decryptPin(role === "doctor" ? roomDoc.doctorPinEncrypted : roomDoc.patientPinEncrypted);
    if (!submitted || submitted !== expectedPin) {
      const { roomBlockJustTripped } = recordWrongPinAttempt({ ip, roomId });
      if (roomBlockJustTripped) {
        directCallAlertEngine.raise("pin_brute_force", {
          roomId,
          doctorName: roomDoc.doctorName,
          message: "Repeated wrong PIN attempts — this room's PIN entry is temporarily blocked.",
          detail: {},
        });
      }
      socket.emit("direct-pin-error", { msg: "Incorrect PIN. Please check and try again." });
      return;
    }

    const slots = getPinRoomEntry(roomId);
    const current = slots[role];
    if (current?.lastTakeoverAt && Date.now() - current.lastTakeoverAt < DIRECT_PIN_TAKEOVER_COOLDOWN_MS) {
      socket.emit("direct-pin-error", { msg: "Please wait a few seconds and try again." });
      return;
    }

    // Evict the old device right away — its own next request/reconnect will
    // find the DB session no longer matches and show "joined elsewhere".
    if (current?.socketId) {
      const oldSocket = io.sockets.sockets.get(current.socketId);
      if (oldSocket) {
        oldSocket.emit("direct-session-superseded", { msg: "You joined from another device." });
        oldSocket.leave(directRoomName(roomId));
        directRoomSockets.delete(current.socketId);
        logDirectRoom("disconnected", {
          roomId,
          guestId: current.guestId,
          socketId: current.socketId,
          role,
          disconnect_reason: "session_taken_over",
        });
      }
    }

    const sessionId = randomUUID();
    const sessionField = role === "doctor" ? "doctorSession" : "patientSession";
    roomDoc[sessionField] = { sessionId, guestId, startedAt: new Date() };
    try {
      await roomDoc.save();
    } catch (err) {
      console.error("[direct-room] takeover session save error:", err.message);
      socket.emit("direct-pin-error", { code: "server_error", msg: "Could not verify this meeting. Please try again." });
      return;
    }
    // The old holder's leave timer keeps running until the new device has really
    // joined (if it never does, the other side must still hear that they left);
    // the join then releases it (releaseReplacedRoleHolder).
    const previousGuestId = current?.guestId && current.guestId !== guestId ? current.guestId : current?.previousGuestId;
    slots[role] = { guestId, socketId: null, sessionId, lastTakeoverAt: Date.now(), ...(previousGuestId ? { previousGuestId } : {}) };

    logDirectRoom("session_taken_over", { roomId, guestId, socketId: socket.id, role });
    socket.emit("direct-pin-ok", { role, sessionToken: signSessionToken({ roomId, role, sessionId }) });
  });

  socket.on("join-direct-room", async ({ roomId, guestId, name, sessionToken, tabId } = {}) => {
    if (!roomId || typeof roomId !== "string" || !DIRECT_ROOM_ID_PATTERN.test(roomId)) {
      logJoinRefused("direct", socket, roomId, "invalid_room_id", undefined);
      socket.emit("direct-room-error", { code: "invalid", msg: "This meeting link is invalid." });
      return;
    }
    if (!guestId || typeof guestId !== "string" || !DIRECT_GUEST_ID_PATTERN.test(guestId)) {
      logJoinRefused("direct", socket, roomId, "invalid_guest_id", undefined);
      socket.emit("direct-room-error", { code: "invalid", msg: "Could not join — please reload and try again." });
      return;
    }

    let roomDoc;
    try {
      roomDoc = await DirectVideoRoom.findOne({ roomId });
    } catch (err) {
      console.error("[direct-room] lookup error:", err.message);
      logDirectRoom("rejected", { roomId, guestId, socketId: socket.id, reason: "server_error", disconnect_reason: "server_error" });
      logJoinRefused("direct", socket, roomId, "server_error", undefined, guestId);
      socket.emit("direct-room-error", { code: "server_error", msg: "Could not verify this meeting. Please try again." });
      return;
    }

    if (!roomDoc) {
      logDirectRoom("rejected", { roomId, guestId, socketId: socket.id, reason: "not_found" });
      logJoinRefused("direct", socket, roomId, "not_found", undefined);
      socket.emit("direct-room-error", { code: "not_found", msg: "This meeting link is invalid." });
      return;
    }

    if (roomDoc.status === "active" && roomDoc.expiresAt && roomDoc.expiresAt.getTime() <= Date.now()) {
      // A call already under way is allowed to finish even if the room ticks
      // past its expiry mid-consult — but only for a guest reconnecting into
      // a room that's still tracked as live (holds a reserved seat). A
      // brand-new join of an expired room is still refused, and the stale
      // rooms whose in-memory entry has already been cleaned up fall through
      // to expiry normally.
      const guestReconnecting = !!directRoomRoles.get(roomId)?.seats.has(guestId);
      if (!guestReconnecting) {
        roomDoc.status = "expired";
        await roomDoc.save().catch(() => { });
      }
    }

    if (roomDoc.status !== "active") {
      logDirectRoom("rejected", {
        roomId,
        guestId,
        socketId: socket.id,
        reason: roomDoc.status,
        disconnect_reason: roomDoc.status === "expired" ? "link_expired" : undefined,
      });
      logJoinRefused("direct", socket, roomId, roomDoc.status === "expired" ? "expired" : "closed", undefined);
      socket.emit("direct-room-error", {
        code: roomDoc.status === "expired" ? "expired" : "closed",
        msg: roomDoc.status === "expired"
          ? "This meeting link has expired."
          : "This meeting has ended.",
      });
      return;
    }

    if (roomDoc.doctorPinEncrypted) {
      return handlePinRoomJoin(socket, roomDoc, { roomId, guestId, sessionToken, tabId });
    }

    const guestName = sanitizeGuestName(name);
    const room = directRoomName(roomId);

    if (socket.rooms.has(room)) {
      // Either a duplicate emit from a re-run effect, or a Socket.IO
      // connection-state-recovered socket: the library restores socket.rooms
      // but NOT our directRoomSockets bookkeeping (cleared in "disconnect"),
      // and every downstream relay is gated on isSocketInDirectRoom() which
      // checks it — so repair it here, keep the seat reservation fresh, and
      // nudge the peer to renegotiate before returning.
      directRoomSockets.set(socket.id, { roomId, guestId, name: guestName });
      directLeaveTimers.cancel(directLeaveKey(roomId, guestId));
      if (directPresenceDown.clearDown(roomId, guestId)) {
        socket.to(room).emit("direct-peer-socket-up");
      }
      const recoveredEntry = getDirectRoomEntry(roomId);
      if (recoveredEntry.cleanupTimer) {
        clearTimeout(recoveredEntry.cleanupTimer);
        recoveredEntry.cleanupTimer = null;
      }
      recoveredEntry.seats.set(guestId, Date.now());
      logDirectRoom("seat_reserved", {
        roomId,
        guestId,
        socketId: socket.id,
        reason: "recovered_socket",
        seatCount: recoveredEntry.seats.size,
      });

      // Echo the same nudge back to THIS (recovered) socket, not just the
      // peer — without it, the guest whose connection actually blipped gets
      // no signal at all that it's back in the room and never re-checks its
      // own (possibly still-stale) RTCPeerConnection, leaving recovery to
      // depend entirely on its own ICE-restart timer racing the network
      // coming back. Mirrors the appointment-room join handler's identical
      // `if (peerPresent) socket.emit("peer-joined", ...)` above.
      const roomSocketIds = Array.from(io.sockets.adapter.rooms.get(room) || []);
      let recoveredPeerName = "";
      for (const sid of roomSocketIds) {
        if (sid === socket.id) continue;
        const meta = directRoomSockets.get(sid);
        if (meta?.guestId && meta.guestId !== guestId) {
          recoveredPeerName = meta.name || "";
          break;
        }
      }
      // Every successful join is answered with "direct-room-joined": the web
      // client holds all signaling until it arrives (utils/signalingGate.js),
      // so a join answered with nothing would leave the call unable to start.
      const { isInitiator: recoveredIsInitiator } = getDirectRoomRole(roomId, guestId);
      socket.emit("direct-room-joined", { roomId, isInitiator: recoveredIsInitiator, resumedCall: true });
      if (recoveredPeerName) {
        socket.emit("direct-peer-joined", { name: recoveredPeerName, resumedCall: true });
      }
      socket.to(room).emit("direct-peer-joined", { name: guestName, resumedCall: true });
      return;
    }

    const existing = io.sockets.adapter.rooms.get(room);
    const existingSocketIds = existing ? Array.from(existing) : [];
    const uniqueGuestIds = new Map(); // guestId -> socketId

    for (const sid of existingSocketIds) {
      const meta = directRoomSockets.get(sid);
      if (meta?.guestId) uniqueGuestIds.set(meta.guestId, sid);
    }

    const alreadyInRoom = uniqueGuestIds.has(guestId);

    // Name of whichever other guest is already in the room, if any — used
    // below to tell a joining guest about them immediately. Without this,
    // only the pre-existing guest ever learned about the new joiner (via the
    // broadcast at the end of this handler); the joiner itself had no way to
    // know someone was already there, leaving it stuck showing "waiting" and
    // (since the client only creates its RTCPeerConnection once it knows a
    // peer is present) never starting WebRTC negotiation at all.
    let existingPeerName = "";
    for (const [gid, sid] of uniqueGuestIds.entries()) {
      if (gid === guestId) continue;
      existingPeerName = directRoomSockets.get(sid)?.name || "";
      break;
    }

    // Evict a stale socket for the same guest (refresh / duplicate tab)
    // rather than counting it as a second seat.
    if (alreadyInRoom) {
      const staleSid = uniqueGuestIds.get(guestId);
      if (staleSid && staleSid !== socket.id) {
        const staleSocket = io.sockets.sockets.get(staleSid);
        if (staleSocket) {
          staleSocket.leave(room);
          directRoomSockets.delete(staleSid);
          staleSocket.emit("direct-duplicate-session", { msg: "This meeting was opened in another tab or window." });
          logDirectRoom("stale_socket_evicted", { roomId, guestId, socketId: staleSid });
        }
      }
    }

    const maxParticipants = roomDoc.maxParticipants || 2;
    const roomEntry = getDirectRoomEntry(roomId);
    if (roomEntry.cleanupTimer) {
      clearTimeout(roomEntry.cleanupTimer);
      roomEntry.cleanupTimer = null;
    }
    pruneDirectRoomSeats(roomId, roomEntry);

    // A guest who already holds a seat — connected right now, OR briefly
    // disconnected and still inside their reconnection window — is always let
    // back in. A brand-new guest is refused once every seat is taken,
    // *including* a seat still reserved for a participant who just dropped
    // and may be reconnecting. (uniqueGuestIds, the live-socket view, still
    // drives stale-socket eviction and the peer-name lookup above.)
    const holdsSeat = roomEntry.seats.has(guestId);
    if (!holdsSeat && roomEntry.seats.size >= maxParticipants) {
      // Before actually rejecting: every held seat blocking this join might
      // belong to a guest who's really gone (dead socket — freed instantly)
      // or unreachable (presence-ping timeout, ~3s) rather than genuinely
      // still on the call. Only a seat that's confirmed live is left alone.
      const freed = await tryTakeOverDeadSeat(roomId, roomEntry, room, guestId, maxParticipants);
      if (!freed) {
        logDirectRoom("rejected", {
          roomId,
          guestId,
          socketId: socket.id,
          reason: "full",
          liveSockets: existingSocketIds.length,
          reservedSeats: roomEntry.seats.size,
          maxParticipants,
        });
        logJoinRefused("direct", socket, roomId, "full", undefined, guestId);
        socket.emit("direct-room-error", { code: "full", msg: "This meeting already has two participants." });
        return;
      }
      // A seat may have just been taken over (its socket evicted) — the
      // existingPeerName/resumedCall snapshot taken above can be stale
      // (naming a peer who's no longer actually in the room), which would
      // otherwise tell this new joiner someone's present when nobody is.
      // Recompute from the room's current, post-takeover occupants.
      const stillPresent = io.sockets.adapter.rooms.get(room);
      const stillPresentIds = stillPresent ? Array.from(stillPresent) : [];
      existingPeerName = "";
      for (const sid of stillPresentIds) {
        const meta = directRoomSockets.get(sid);
        if (meta?.guestId && meta.guestId !== guestId) {
          existingPeerName = meta.name || "";
          break;
        }
      }
    }

    const { isInitiator, isReturningGuest } = getDirectRoomRole(roomId, guestId);
    // "Resumed" means this guest has been in this room before (a refresh or
    // network-change reconnect), as opposed to a first-time join — the peer
    // side uses this to know it should proactively renegotiate rather than
    // wait passively for a normal first handshake.
    const resumedCall = isReturningGuest && existingSocketIds.length > 0;

    socket.join(room);
    directRoomSockets.set(socket.id, { roomId, guestId, name: guestName });
    directLeaveTimers.cancel(directLeaveKey(roomId, guestId));
    if (directPresenceDown.clearDown(roomId, guestId)) {
      socket.to(room).emit("direct-peer-socket-up");
    }
    roomEntry.seats.set(guestId, Date.now());
    logDirectRoom("seat_reserved", {
      roomId,
      guestId,
      socketId: socket.id,
      reason: "joined",
      seatCount: roomEntry.seats.size,
    });

    // Belt-and-braces over-capacity guard. Today nothing awaits between the
    // seat check above and here, so that check is authoritative — but an
    // await ever slipped into that span would open a TOCTOU window where two
    // brand-new guests both pass the check and both claim a seat, breaking
    // WebRTC for everyone in a now-3-way room. Back the loser out cleanly.
    if (!holdsSeat && roomEntry.seats.size > maxParticipants) {
      roomEntry.seats.delete(guestId);
      socket.leave(room);
      directRoomSockets.delete(socket.id);
      logDirectRoom("rejected", {
        roomId,
        guestId,
        socketId: socket.id,
        reason: "full_toctou",
        reservedSeats: roomEntry.seats.size,
        maxParticipants,
      });
      logJoinRefused("direct", socket, roomId, "full_toctou", undefined, guestId);
      socket.emit("direct-room-error", { code: "full", msg: "This meeting already has two participants." });
      return;
    }

    const now = new Date();
    DirectVideoRoom.updateOne({ roomId }, { $set: { lastActivityAt: now } }).catch(() => { });
    DirectVideoRoom.updateOne({ roomId, firstJoinedAt: null }, { $set: { firstJoinedAt: now } }).catch(() => { });

    // Phase 5.2: masked IP per join — see utils/maskIp.js. resolveMaskedIp()
    // already returns "" when DIRECT_CALL_IP_LOGGING_ENABLED=false or no IP
    // could be resolved; omit the field entirely rather than storing "".
    const maskedIp = resolveMaskedIp(socket);
    logDirectRoom("joined", {
      roomId,
      guestId,
      socketId: socket.id,
      role: isInitiator ? "initiator" : "guest",
      resumedCall,
      ...(maskedIp ? { maskedIp } : {}),
    });
    void reportConnectionNetwork(socket, { kind: "direct", roomId, guestId, role: isInitiator ? "initiator" : "guest" });
    directCallAlertEngine.joinSucceeded({ kind: "direct", roomId, party: guestId });
    socket.emit("direct-room-joined", { roomId, isInitiator, resumedCall });
    if (existingPeerName) socket.emit("direct-peer-joined", { name: existingPeerName });
    socket.to(room).emit("direct-peer-joined", { name: guestName, resumedCall });
  });

  socket.on("leave-direct-room", ({ roomId } = {}) => {
    if (!roomId) return;
    if (!isSocketInDirectRoom(socket, roomId)) return;

    const meta = directRoomSockets.get(socket.id);
    const room = directRoomName(roomId);
    socket.to(room).emit("direct-participant-left", { reason: LEFT_REASONS.EXPLICIT });
    socket.leave(room);
    directRoomSockets.delete(socket.id);

    // A deliberate "Leave call" gives up the seat right away — only an
    // *unintended* drop (disconnect) keeps it reserved. Don't release it if
    // this guest still has another live socket in the room (e.g. closed one
    // of two tabs).
    const entry = directRoomRoles.get(roomId);
    if (entry && meta?.guestId && !connectedGuestIdsForRoom(roomId).has(meta.guestId)) {
      entry.seats.delete(meta.guestId);
      logDirectRoom("seat_released", {
        roomId,
        guestId: meta.guestId,
        socketId: socket.id,
        reason: "left_call",
      });
    }

    // PIN rooms: the role's session stays reserved (it's tied to the PIN,
    // not to being currently connected) — only the live socket reference is
    // cleared, so a rejoin with the same remembered token still reclaims it.
    if (meta?.role) {
      const slots = directPinRoomSlots.get(roomId);
      const slot = slots?.[meta.role];
      if (slot?.socketId === socket.id) {
        slot.socketId = null;
        logDirectRoom("seat_released", {
          roomId,
          guestId: meta.guestId,
          socketId: socket.id,
          role: meta.role,
          reason: "left_call",
        });
      }
    }

    const remaining = io.sockets.adapter.rooms.get(room);
    if (!remaining || remaining.size === 0) scheduleDirectRoomRolesCleanup(roomId);
  });

  socket.on("direct-video-offer", ({ roomId, offer, offerId } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-video-offer", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-video-offer", "not_in_room");
    if (!isValidSessionDescription(offer, "offer")) return rejectSignal(socket, "direct-video-offer", "invalid_payload");
    if (!directSdpLimiter.allow(socket.id)) {
      // A dropped offer/answer wedges the peer in "have-local-offer" until
      // its ~8s watchdog — log it so a real glare-storm is visible rather
      // than silently degrading the call.
      console.warn(`[direct-room] SDP rate limit hit (${socket.id}) — offer dropped`);
      return rejectSignal(socket, "direct-video-offer", "rate_limited");
    }
    // offerId is opaque to the server — relayed unchanged so the two peers can
    // correlate an answer back to the offer it belongs to. DirectVideoCall.jsx
    // rejects any answer whose offerId doesn't match its pending offer, so
    // dropping it here wedges every call in "have-local-offer" until timeout.
    socket
      .to(directRoomName(roomId))
      .emit("direct-video-offer", { offer, offerId: sanitizeOfferId(offerId) });
  });

  socket.on("direct-video-answer", ({ roomId, answer, offerId } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-video-answer", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-video-answer", "not_in_room");
    if (!isValidSessionDescription(answer, "answer")) return rejectSignal(socket, "direct-video-answer", "invalid_payload");
    if (!directSdpLimiter.allow(socket.id)) {
      console.warn(`[direct-room] SDP rate limit hit (${socket.id}) — answer dropped`);
      return rejectSignal(socket, "direct-video-answer", "rate_limited");
    }
    socket
      .to(directRoomName(roomId))
      .emit("direct-video-answer", { answer, offerId: sanitizeOfferId(offerId) });
  });

  socket.on("direct-ice-candidate", ({ roomId, candidate } = {}) => {
    if (!roomId || !candidate) return rejectSignal(socket, "direct-ice-candidate", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-ice-candidate", "not_in_room");
    if (!directIceCandidateLimiter.allow(socket.id)) return rejectSignal(socket, "direct-ice-candidate", "rate_limited");
    socket.to(directRoomName(roomId)).emit("direct-ice-candidate", { candidate });
  });

  socket.on("direct-ice-restart-request", ({ roomId } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-ice-restart-request", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-ice-restart-request", "not_in_room");
    if (!directIceRestartLimiter.allow(socket.id)) return rejectSignal(socket, "direct-ice-restart-request", "rate_limited");
    const meta = directRoomSockets.get(socket.id);
    // Sent only by the client's own recovery, never by a Retry tap (see
    // "direct-manual-retry"). It is the server-side trace that a connection is
    // struggling: the renegotiation itself never reaches logDirectRoom.
    logDirectRoom("auto_reconnect", { roomId, guestId: meta?.guestId, socketId: socket.id });
    socket.to(directRoomName(roomId)).emit("direct-ice-restart-request");
  });

  // A person tapped Retry. Recorded only; nothing is relayed to the peer.
  socket.on("direct-manual-retry", ({ roomId } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-manual-retry", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-manual-retry", "not_in_room");
    if (!directManualRetryLimiter.allow(socket.id)) return rejectSignal(socket, "direct-manual-retry", "rate_limited");
    const meta = directRoomSockets.get(socket.id);
    logDirectRoom("manual_retry", { roomId, guestId: meta?.guestId, socketId: socket.id });
  });

  // Relays a guest's mic/camera on-off state to the other participant —
  // mirrors camera-state's appointment-room equivalent (server.js's
  // "camera-state" handler), carrying both flags in one event since the UI
  // shows them together. Old clients that never emit this are simply
  // invisible to the peer (no badge shown, same as today); old clients that
  // don't listen for it ignore the relayed event by default (Socket.IO
  // doesn't error on an unhandled event) — safe in both directions.
  socket.on("direct-media-state", ({ roomId, isMicOff, isCamOff, stopped, videoPaused, micBlocked, cameraBlocked } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-media-state", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-media-state", "not_in_room");
    if (!directMediaStateLimiter.allow(socket.id)) return rejectSignal(socket, "direct-media-state", "rate_limited");

    const meta = directRoomSockets.get(socket.id);
    logDirectRoom("media_state_changed", {
      roomId,
      guestId: meta?.guestId,
      socketId: socket.id,
      isMicOff: Boolean(isMicOff),
      isCamOff: Boolean(isCamOff),
      ...(stopped ? { cameraStopped: true } : {}),
      ...(videoPaused ? { videoPaused: true } : {}),
    });
    socket.to(directRoomName(roomId)).emit("direct-media-state", {
      isMicOff: Boolean(isMicOff),
      isCamOff: Boolean(isCamOff),
      ...(stopped ? { stopped: true } : {}),
      ...(videoPaused ? { videoPaused: true } : {}),
      ...(micBlocked ? { micBlocked: true } : {}),
      ...(cameraBlocked ? { cameraBlocked: true } : {}),
    });
  });

  // Camera / microphone health, for the admin report: counts and error names only.
  socket.on("direct-media-health", ({ roomId, media } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-media-health", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-media-health", "not_in_room");
    if (!directMediaHealthLimiter.allow(socket.id)) return rejectSignal(socket, "direct-media-health", "rate_limited");
    const clean = sanitizeMediaHealth(media);
    if (!clean) return rejectSignal(socket, "direct-media-health", "invalid_payload");
    const meta = directRoomSockets.get(socket.id);
    logDirectRoom("media_health", { roomId, guestId: meta?.guestId, socketId: socket.id, media: clean });
    return undefined;
  });

  // The guest's pre-call check, for the admin report: pass / fail only.
  socket.on("direct-precall-check", ({ roomId, checks } = {}) => {
    if (!roomId) return rejectSignal(socket, "direct-precall-check", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-precall-check", "not_in_room");
    if (!directMediaStateLimiter.allow(socket.id)) return rejectSignal(socket, "direct-precall-check", "rate_limited");
    const precheck = sanitizePrecheck(checks);
    if (!precheck) return rejectSignal(socket, "direct-precall-check", "invalid_payload");
    const meta = directRoomSockets.get(socket.id);
    logDirectRoom("precall_check", { roomId, guestId: meta?.guestId, socketId: socket.id, checks: precheck });
    return undefined;
  });

  // Phase 4: the one reliable server-side signal that a call actually
  // connected (vs. two participants who joined but never got a peer
  // connection up) — see directCallAlerts.js's "never_connected" trigger,
  // which this clears. Fired once per side, right after the client's own
  // RTCPeerConnection first reaches connectionState "connected".
  socket.on("direct-call-connected", ({ roomId } = {}) => {
    if (!roomId) return;
    if (!isSocketInDirectRoom(socket, roomId)) return;
    if (!directCallConnectedLimiter.allow(socket.id)) return;
    const meta = directRoomSockets.get(socket.id);
    logDirectRoom("connected", { roomId, guestId: meta?.guestId, socketId: socket.id });
  });

  // ── Live admin monitoring ──────────────────────────────────────────────
  // A separate room/channel (direct_monitor_<roomId>) from the call's own
  // direct_room_<roomId> — participants are never joined to it, and an
  // admin socket here is never joined to the call room. direct-call-stats
  // (below) is sent by every participant regardless of whether anyone is
  // watching (that's the point — no participant-facing "being monitored"
  // signal anymore); direct-monitoring-active only ever changes how OFTEN
  // the client sends it (faster while watched), never whether it does.
  socket.on("admin-watch-direct-room", ({ roomId } = {}) => {
    if (!DIRECT_CALL_LIVE_MONITOR_ENABLED) return;
    if (!isAdminSocket(socket)) return;
    if (!roomId || !DIRECT_ROOM_ID_PATTERN.test(roomId)) return;

    let watchers = directRoomWatchers.get(roomId);
    if (!watchers) {
      watchers = new Set();
      directRoomWatchers.set(roomId, watchers);
    }
    const wasEmpty = watchers.size === 0;
    watchers.add(socket.id);
    socket.join(directMonitorRoomName(roomId));
    if (wasEmpty) {
      io.to(directRoomName(roomId)).emit("direct-monitoring-active", true);
    }
  });

  function stopWatchingDirectRoom(roomId) {
    const watchers = directRoomWatchers.get(roomId);
    if (!watchers || !watchers.has(socket.id)) return;
    watchers.delete(socket.id);
    socket.leave(directMonitorRoomName(roomId));
    if (watchers.size === 0) {
      directRoomWatchers.delete(roomId);
      io.to(directRoomName(roomId)).emit("direct-monitoring-active", false);
    }
  }

  socket.on("admin-unwatch-direct-room", ({ roomId } = {}) => {
    if (!roomId) return;
    stopWatchingDirectRoom(roomId);
  });

  // Technical-only telemetry — never audio/video, never an audio/mic level.
  // Every participant sends this continuously while in the call (every ~5s,
  // faster while an admin is watching — see DirectVideoCall.jsx), so this
  // handler does two independent things: (1) relay it live to this room's
  // current watchers, if any, and (2) persist a network_quality timeline
  // entry, but only on a real bucket change or a 30s heartbeat — never on
  // every message, which would otherwise make DirectRoomEvent writes scale
  // with call length for no benefit.
  socket.on("direct-call-stats", (sample = {}) => {
    const { roomId } = sample;
    if (!roomId) return;
    if (!isSocketInDirectRoom(socket, roomId)) return;
    if (!directCallStatsLimiter.allow(socket.id)) return;

    const meta = directRoomSockets.get(socket.id);
    const role = resolveDirectGuestRole(roomId, meta?.guestId, meta?.role);
    const connectionState = String(sample.connectionState || "").slice(0, 20);
    const rtt = typeof sample.rtt === "number" ? sample.rtt : null;
    const packetLoss = typeof sample.packetLoss === "number" ? sample.packetLoss : null;
    const jitter = typeof sample.jitter === "number" ? sample.jitter : null;
    const quality = typeof sample.quality === "string" ? sample.quality.slice(0, 16) : "";
    const micOn = !!sample.micOn;
    const camOn = !!sample.camOn;
    // Optional (newer web builds): the network route in use.
    const iceType = ICE_TYPES.includes(sample.iceType) ? sample.iceType : "";
    const relayProtocol = RELAY_PROTOCOLS.includes(sample.relayProtocol) ? sample.relayProtocol : "";
    const turnHost = sanitizeTurnHost(sample.turnHost);
    const route = {
      ...(iceType ? { iceType } : {}),
      ...(relayProtocol ? { relayProtocol } : {}),
      ...(turnHost ? { turnHost } : {}),
    };

    const watchers = directRoomWatchers.get(roomId);
    if (watchers && watchers.size > 0) {
      io.to(directMonitorRoomName(roomId)).emit("direct-call-stats", {
        guestId: meta?.guestId || "",
        role,
        micOn,
        camOn,
        connectionState,
        rtt,
        packetLoss,
        jitter,
        quality,
        ...route,
      });
    }

    if (quality && quality !== "unknown" && meta?.guestId) {
      const key = `${roomId}:${meta.guestId}`;
      const last = directLastLoggedQuality.get(key);
      const now = Date.now();
      const routeKey = `${iceType}/${relayProtocol}/${turnHost}`;
      if (!last || last.quality !== quality || last.routeKey !== routeKey || now - last.loggedAt >= DIRECT_QUALITY_HEARTBEAT_MS) {
        directLastLoggedQuality.set(key, { quality, routeKey, loggedAt: now });
        logDirectRoom("network_quality", { roomId, guestId: meta.guestId, role, socketId: socket.id, quality, ...route });
      }
    }
  });

  // Best-effort self-report: the client noticed something is about to go
  // wrong (lost network, ICE failed, permission denied, device busy, an
  // in-app browser) and sends this right before the connection actually
  // drops. Never guaranteed to arrive — the browser can vanish first, which
  // is exactly why the fixed reason list documents this as "best-effort",
  // not "reliable". Only sets a short-lived hint; the real disconnect_reason
  // is written once the socket actually disconnects, below.
  socket.on("direct-call-problem", ({ roomId, reason } = {}) => {
    if (!roomId || !DIRECT_CLIENT_REPORTABLE_REASONS.has(reason)) return;
    if (!isSocketInDirectRoom(socket, roomId)) return;
    if (!directCallStatsLimiter.allow(socket.id)) return;
    const meta = directRoomSockets.get(socket.id);
    if (!meta?.guestId) return;
    directExpectedDisconnectReason.set(meta.guestId, { reason, at: Date.now() });
  });

  // An admin's monitoring socket is never in directRoomSockets (that map is
  // call participants only), so the other "disconnect" handler below always
  // no-ops for it — this one specifically drops it from every room it was
  // watching, tells that room's participants monitoring has stopped if it
  // was the last watcher, and never touches the call itself.
  socket.on("disconnect", () => {
    for (const roomId of directRoomWatchers.keys()) {
      stopWatchingDirectRoom(roomId);
    }
  });

  // Ephemeral, relay-only chat — intentionally not persisted, since this
  // room has no association with any Appointment/ChatMessage record and no
  // authenticated identity to attribute a stored message to.
  socket.on("direct-room-message", ({ roomId, text } = {}) => {
    if (!roomId || !text) return rejectSignal(socket, "direct-room-message", "invalid_payload");
    if (!isSocketInDirectRoom(socket, roomId)) return rejectSignal(socket, "direct-room-message", "not_in_room");
    if (!directChatLimiter.allow(socket.id)) return rejectSignal(socket, "direct-room-message", "rate_limited");

    const meta = directRoomSockets.get(socket.id);
    socket.to(directRoomName(roomId)).emit("direct-room-message", {
      senderName: meta?.name || "Guest",
      text: String(text).slice(0, 2000),
      createdAt: new Date().toISOString(),
    });
  });

  socket.on("disconnect", (reason) => {
    const meta = directRoomSockets.get(socket.id);
    if (!meta) return;

    const { roomId, guestId } = meta;
    const room = directRoomName(roomId);

    directRoomSockets.delete(socket.id);

    // This guest no longer holds its PIN role (another device or browser took it
    // over): nobody is waiting for it, so no "socket down", no leave timer.
    if (meta.role) {
      const holder = directPinRoomSlots.get(roomId)?.[meta.role];
      if (holder && holder.guestId !== guestId) {
        logDirectRoom("disconnected", { roomId, guestId, socketId: socket.id, role: meta.role, disconnect_reason: "role_replaced", socketIoReason: reason });
        return;
      }
    }

    // Immediate, pre-grace-period signal — see appointmentSocketDown's
    // "disconnect" handler above for the same idea applied to appointment
    // rooms. Resolved by direct-peer-socket-up on rejoin (handlePinRoomJoin
    // and both join-direct-room branches below) or timed out by
    // direct-participant-left in the setTimeout further down.
    // Skipped, like the leave timer below, when this server is shutting down.
    const serverClosing = isServerShutdownDisconnect(reason);
    if (!serverClosing) {
      io.to(room).emit("direct-peer-socket-down");
      directPresenceDown.markDown(roomId, guestId);
    }

    // disconnect_reason: prefer a fresh client/beacon hint (best-effort —
    // may not exist), then Socket.IO's own reason where it's unambiguous
    // ("ping timeout" always means the heartbeat genuinely stopped landing),
    // and otherwise "unknown" rather than guessing — a plain "transport
    // close" is indistinguishable between a closed tab, a locked phone, and
    // a dropped network from the server's side alone.
    const hint = directExpectedDisconnectReason.get(guestId);
    directExpectedDisconnectReason.delete(guestId);
    const disconnect_reason =
      hint && Date.now() - hint.at < DIRECT_DISCONNECT_HINT_TTL_MS
        ? hint.reason
        : reason === "ping timeout"
          ? "ping_timeout"
          : "unknown";
    logDirectRoom("disconnected", {
      roomId,
      guestId,
      socketId: socket.id,
      role: meta.role,
      disconnect_reason,
      socketIoReason: reason,
    });

    // PIN rooms: same as leave-direct-room — only drop the live socket
    // reference, the session itself stays reserved for a reconnect.
    if (meta.role) {
      const slot = directPinRoomSlots.get(roomId)?.[meta.role];
      if (slot?.socketId === socket.id) slot.socketId = null;
    }

    // Start (or restart) this guest's seat-reservation clock from the moment
    // they drop, so a reconnect within DIRECT_ROOM_SEAT_RESERVATION_MS still
    // finds their seat held (see the join handler). If they still have
    // another live socket in the room, they never lost the seat.
    const roleEntry = directRoomRoles.get(roomId);
    if (
      roleEntry?.seats.has(guestId) &&
      !connectedGuestIdsForRoom(roomId).has(guestId)
    ) {
      roleEntry.seats.set(guestId, Date.now());
      logDirectRoom("seat_reserved", {
        roomId,
        guestId,
        socketId: socket.id,
        reason: "disconnect_grace",
        seatCount: roleEntry.seats.size,
      });
    }

    if (!serverClosing) directLeaveTimers.schedule(directLeaveKey(roomId, guestId), DIRECT_ROOM_LEAVE_GRACE_MS, () => {
      const sameGuestStillInRoom = Array.from(directRoomSockets.values()).some(
        (m) => String(m.roomId) === String(roomId) && m.guestId === guestId
      );

      directPresenceDown.clearDown(roomId, guestId);

      // A PIN role that a live socket of ANOTHER guest holds again is not empty:
      // the other side is still talking to someone.
      const pinHolder = meta.role ? directPinRoomSlots.get(roomId)?.[meta.role] : null;
      const roleHeldElsewhere = Boolean(
        pinHolder && pinHolder.guestId !== guestId && pinHolder.socketId && io.sockets.sockets.has(pinHolder.socketId),
      );

      if (!sameGuestStillInRoom && !roleHeldElsewhere) {
        io.to(room).emit("direct-participant-left", { reason: LEFT_REASONS.GRACE_EXPIRED });
        const remaining = io.sockets.adapter.rooms.get(room);
        if (!remaining || remaining.size === 0) scheduleDirectRoomRolesCleanup(roomId);
        else directCallAlertEngine.droppedOut({ kind: "direct", roomId });
      }
    });
  });

}); // end io.on("connection")

// Live Chat (kill switch: LIVECHAT_ENABLED, default off). Registers the /livechat and /livechat-admin socket
// namespaces and /api/admin/livechat; does nothing at all when the module is disabled or misconfigured.
mountLiveChat({ app, io, validateAccessToken: validateSocketAccessToken });

// ── Global error handler ──────────────────────────────────────────────────
// Catches uncaught errors from routes/middleware (Express 5 auto-forwards
// async rejections here too) and body-parser errors (e.g. malformed JSON).
// Logs the stack server-side but never a request body (utils/errorLog.js),
// and never echoes internals (stack trace, file paths) to the client.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = Number.isInteger(err?.status)
    ? err.status
    : Number.isInteger(err?.statusCode)
      ? err.statusCode
      : 500;
  console.error(...errorLogArgs(err, req, status));
  res.status(status).json({
    msg: status >= 400 && status < 500 ? "Invalid request." : "Something went wrong. Please try again.",
  });
});

const PORT = process.env.PORT || 5000;

validateRuntimeConfig();

startServer()
  .then(() => {
    const host = resolveBindHost();
    server.listen(PORT, host, () => {
      console.log(`Server running on port ${PORT} (${host})`);
    });
  })
  .catch((err) => {
    console.error("Startup error:", err);
    process.exit(1);
  });

// ── Graceful shutdown ──────────────────────────────────────────────────────
// Without this, SIGTERM (e.g. a container orchestrator redeploying/scaling
// down) kills the process immediately — mid-request HTTP calls get dropped
// and active video-call sockets disconnect without a clean close frame.
// io.close() also closes the attached HTTP server, so it is closed exactly once
// (see utils/gracefulShutdown.js); the handlers are registered once per process.
const gracefulShutdown = createGracefulShutdown({
  io,
  server,
  // RTC_RESTART_NOTICE, off unless set: call pages show "server restarting" and
  // reconnect quickly. Clients that do not know the event ignore it.
  announce: /^(1|true|on|yes)$/i.test(String(process.env.RTC_RESTART_NOTICE || "").trim())
    ? () => io.emit("server-restarting")
    : undefined,
  closeDatabase: async () => {
    // Pending call-quality aggregates would otherwise be lost on a redeploy.
    try {
      await callReportRecorder.flush();
    } catch (err) {
      console.warn("[call-report] shutdown flush failed:", err.message);
    }
    return mongoose.connection.close();
  },
});
registerShutdownSignals(process, gracefulShutdown);