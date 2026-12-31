// Boot work that needs the database: connect, seed default accounts and data, start background jobs.
// Moved unchanged from server.js.
const bcrypt = require("bcryptjs");
const { randomInt, randomBytes } = require("crypto");
const connectDB = require("../config/db");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const { ensureBucketCors } = require("../config/s3");
const { initGeoIp } = require("../utils/geoIp");
const { scheduleRetentionCleanup } = require("../jobs/retentionJobs");
const { scheduleSearchAnalyticsRollup } = require("../jobs/searchAnalyticsJobs");
const { scheduleInvoiceReconciliation } = require("../jobs/invoiceReconciliationJob");
const { schedulePendingReports } = require("../jobs/pendingReportsJob");
const { scheduleConsultationRecordingJob } = require("../jobs/consultationRecordingJob");
const { scheduleEmailSync } = require("../jobs/emailSyncJob");
const { scheduleWhiteLabelWebhooks } = require("../jobs/whiteLabelWebhookJob");
const { startMarketingWorker } = require("../services/marketing/worker");
const { seedLiveChatDefaults } = require("../services/liveChat");
const { ensureDefaults: ensureRetentionDefaults } = require("../controllers/retentionController");
const { seedCategoryPricing } = require("../models/CategoryPricing");
const { backfillCategoryPricingSlugs, normalizeCategoryPricingCurrency } = require("../utils/categoryPricing");
const { allowedOrigins } = require("../config/corsOrigins");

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
  scheduleRetentionCleanup();
  scheduleSearchAnalyticsRollup(); // no-op unless search analytics is enabled; never throws or blocks startup
  scheduleInvoiceReconciliation();
  schedulePendingReports();
  scheduleConsultationRecordingJob();
  scheduleEmailSync();
  scheduleWhiteLabelWebhooks();
  startMarketingWorker(); // no-op unless MARKETING_ENABLED=true
  await seedLiveChatDefaults().catch((err) => console.error("[livechat] seed failed:", err.message));

  await ensureBucketCors(allowedOrigins);

  // Optional: loads the DB-IP City Lite DB used to pre-fill a new user's location.
  // Non-blocking and non-fatal — signup works without it.
  initGeoIp().catch(() => {});
};

module.exports = { startServer, seedDefaultAccount };
