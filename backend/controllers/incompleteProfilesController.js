// controllers/incompleteProfilesController.js
//
// Admin "Incomplete Profiles" (Users menu): patient signups that started but have no account
// yet (models/PendingRegistration.js). List with filters, search and server-side paging; view
// one; delete one; delete several. Admin and super admin (routes/admin.js).
const mongoose = require("mongoose");
const PendingRegistration = require("../models/PendingRegistration");
const User = require("../models/User");
const { recordActivity } = require("../utils/activityLogger");
const { toAdminRow } = require("../utils/pendingRegistration");

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const MAX_BULK_IDS = 50;
const SEARCH_MAX = 100;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const METHODS = new Set(["email", "google"]);
const STEPS = new Set(["typing", "otp", "profile", "completed"]);
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  lastAttempt: { lastAttemptAt: -1, _id: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "YYYY-MM-DD" (or any date string) → Date, or null when it isn't one.
function parseDate(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value.trim());
  return Number.isNaN(date.getTime()) ? null : date;
}

// The Mongo filter for the list query. Unknown filter values are ignored, not errors.
function buildFilter(query = {}) {
  const filter = {};
  if (METHODS.has(query.method)) filter.signupMethod = query.method;
  if (STEPS.has(query.step)) filter.pendingStep = query.step;

  const from = parseDate(query.from);
  const to = parseDate(query.to);
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) {
      // A plain date ("2026-12-03") includes that whole day (UTC); a full timestamp is used as is.
      if (DATE_ONLY.test(query.to.trim())) filter.createdAt.$lt = new Date(to.getTime() + DAY_MS);
      else filter.createdAt.$lte = to;
    }
  }

  const q = typeof query.q === "string" ? query.q.trim().slice(0, SEARCH_MAX) : "";
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ name: pattern }, { email: pattern }, { mobile: pattern }];
  }
  return filter;
}

// Emails among `emails` that already have an account.
async function registeredEmails(emails) {
  if (!emails.length) return new Set();
  const users = await User.find({ email: { $in: emails } }).select("email").lean();
  return new Set(users.map((u) => u.email));
}

// GET /api/admin/incomplete-profiles?page&limit&q&method&step&from&to&sort
const listIncompleteProfiles = async (req, res) => {
  try {
    const query = req.query || {};
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT));
    const sort = SORTS[query.sort] || SORTS.newest;
    const filter = buildFilter(query);

    // This list is polled every few seconds by the admin page, so it stays at most three
    // indexed queries: the page (sorted on an indexed field), the count (read from the
    // collection's metadata when nothing is filtered), and the account check for the page's
    // rows that are not completed (skipped when there are none).
    const unfiltered = Object.keys(filter).length === 0;
    const [docs, total] = await Promise.all([
      PendingRegistration.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      unfiltered ? PendingRegistration.estimatedDocumentCount() : PendingRegistration.countDocuments(filter),
    ]);
    const registered = await registeredEmails(
      docs.filter((d) => d.pendingStep !== "completed").map((d) => d.email)
    );

    return res.status(200).json({
      rows: docs.map((d) => toAdminRow(d, registered.has(d.email))),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch (error) {
    console.error("listIncompleteProfiles error:", error);
    return res.status(500).json({ msg: "Failed to fetch incomplete profiles." });
  }
};

// GET /api/admin/incomplete-profiles/:id
const getIncompleteProfile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ msg: "Record not found." });
    const doc = await PendingRegistration.findById(req.params.id).lean();
    if (!doc) return res.status(404).json({ msg: "Record not found." });
    const registered = await registeredEmails([doc.email]);

    await recordActivity(req, {
      action: "ADMIN_VIEW_PENDING_REGISTRATION",
      resource: "PendingRegistration",
      resourceId: String(doc._id),
      details: { email: doc.email, signupMethod: doc.signupMethod, pendingStep: doc.pendingStep },
    });

    return res.status(200).json(toAdminRow(doc, registered.has(doc.email)));
  } catch (error) {
    console.error("getIncompleteProfile error:", error);
    return res.status(500).json({ msg: "Failed to fetch the record." });
  }
};

// DELETE /api/admin/incomplete-profiles/:id
const deleteIncompleteProfile = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ msg: "Record not found." });
    const doc = await PendingRegistration.findByIdAndDelete(req.params.id).lean();
    if (!doc) return res.status(404).json({ msg: "Record not found." });

    await recordActivity(req, {
      action: "ADMIN_DELETE_PENDING_REGISTRATION",
      resource: "PendingRegistration",
      resourceId: String(doc._id),
      details: { email: doc.email, signupMethod: doc.signupMethod, pendingStep: doc.pendingStep },
    });

    return res.status(200).json({ msg: "Record deleted.", deletedCount: 1 });
  } catch (error) {
    console.error("deleteIncompleteProfile error:", error);
    return res.status(500).json({ msg: "Failed to delete the record." });
  }
};

// POST /api/admin/incomplete-profiles/bulk-delete  { ids: [...] }
// At most 50 ids; ids that are not valid ObjectIds are ignored. One activity entry for the batch.
const bulkDeleteIncompleteProfiles = async (req, res) => {
  try {
    const raw = req.body?.ids;
    if (!Array.isArray(raw) || raw.length === 0) {
      return res.status(400).json({ msg: "Select at least one record." });
    }
    if (raw.length > MAX_BULK_IDS) {
      return res.status(400).json({ msg: `At most ${MAX_BULK_IDS} records can be deleted at once.` });
    }

    const ids = [...new Set(raw.filter((id) => typeof id === "string" && mongoose.isValidObjectId(id)))];
    if (!ids.length) return res.status(200).json({ msg: "Nothing to delete.", deletedCount: 0 });

    const docs = await PendingRegistration.find({ _id: { $in: ids } }).select("_id email").lean();
    if (!docs.length) return res.status(200).json({ msg: "Nothing to delete.", deletedCount: 0 });

    const result = await PendingRegistration.deleteMany({ _id: { $in: docs.map((d) => d._id) } });
    const deletedCount = result?.deletedCount ?? 0;

    await recordActivity(req, {
      action: "ADMIN_BULK_DELETE_PENDING_REGISTRATIONS",
      resource: "PendingRegistration",
      details: { count: deletedCount, emails: docs.map((d) => d.email) },
    });

    return res.status(200).json({
      msg: `${deletedCount} record${deletedCount === 1 ? "" : "s"} deleted.`,
      deletedCount,
    });
  } catch (error) {
    console.error("bulkDeleteIncompleteProfiles error:", error);
    return res.status(500).json({ msg: "Failed to delete the records." });
  }
};

module.exports = {
  listIncompleteProfiles,
  getIncompleteProfile,
  deleteIncompleteProfile,
  bulkDeleteIncompleteProfiles,
  _internals: { buildFilter, SORTS },
};
