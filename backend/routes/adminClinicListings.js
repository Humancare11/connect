// Admin → Clinic Listings: "List your clinic" submissions from doctor onboarding.
// Mounted at /api/admin/clinic-listings. Admin and superadmin only, like the rest of the page.
const express = require("express");
const mongoose = require("mongoose");
const ClinicListing = require("../models/ClinicListing");
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const { verifyAdminToken, adminOnly } = require("../middleware/verifyToken");
const { recordActivity } = require("../utils/activityLogger");
const { clinicNameKey, CLINIC_TYPES } = require("../utils/clinicListing");

const router = express.Router();
const STATUSES = ["new", "contacted", "approved", "closed"];
const PAGE_SIZES = [10, 20, 50, 100];
const NOTE_MAX = 1000;
const DAY = 24 * 60 * 60 * 1000;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const text = (value, max = 100) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const dateOnly = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value, 10));
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return Number.isNaN(date.getTime()) ? null : date;
};

// The Mongo filter for the list's search and filters (everything but status, which the counts need without).
async function listFilter(query) {
  const and = [];
  const q = text(query.q);
  if (q) {
    const re = new RegExp(escapeRegex(q), "i");
    const doctors = await Doctor.find({ $or: [{ name: re }, { email: re }] }).select("_id").limit(500).lean();
    and.push({ $or: [{ clinicName: re }, { contactPerson: re }, { email: re }, { submittedByDoctorId: { $in: doctors.map((d) => d._id) } }] });
  }
  const type = text(query.clinicType);
  if (type) and.push({ clinicType: type });
  const country = text(query.country);
  if (country) and.push({ country: new RegExp(`^${escapeRegex(country)}$`, "i") });
  // Date range: from / to (YYYY-MM-DD, whole days, UTC), or days = the last N days.
  const created = {};
  const days = Number(query.days);
  if (Number.isInteger(days) && days > 0 && days <= 3650) created.$gte = new Date(Date.now() - days * DAY);
  const from = dateOnly(query.from);
  const to = dateOnly(query.to);
  if (from) created.$gte = from;
  if (to) created.$lt = new Date(to.getTime() + DAY);
  if (Object.keys(created).length) and.push({ createdAt: created });
  return and.length ? { $and: and } : {};
}

// How many listings the same doctor sent with the same clinic name (any case or spacing), per listing.
async function duplicateCounts(items) {
  const doctorIds = [...new Set(items.map((i) => String(i.submittedByDoctorId?._id || i.submittedByDoctorId || "")).filter(Boolean))];
  if (!doctorIds.length) return new Map();
  const all = await ClinicListing.find({ submittedByDoctorId: { $in: doctorIds } }).select("clinicName submittedByDoctorId").lean();
  const groups = new Map();
  for (const l of all) {
    const key = `${l.submittedByDoctorId}|${clinicNameKey(l.clinicName)}`;
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  return new Map(items.map((i) => [String(i._id), groups.get(`${i.submittedByDoctorId?._id || i.submittedByDoctorId}|${clinicNameKey(i.clinicName)}`) || 1]));
}

// GET /api/admin/clinic-listings
//   Without ?page: the earlier answer, an array of the latest 500 listings (kept for older screens).
//   With ?page: { items, total, page, limit, counts: { all, new, contacted, approved, closed }, countries, clinicTypes }.
//   Filters: q, status, clinicType, country, days | from, to.
router.get("/", verifyAdminToken, adminOnly, async (req, res) => {
  try {
    if (req.query.page === undefined) {
      const listings = await ClinicListing.find()
        .select("-internalNote")
        .populate("submittedByDoctorId", "name email doctorId")
        .sort({ createdAt: -1 })
        .limit(500)
        .lean();
      return res.json(listings);
    }
    const base = await listFilter(req.query);
    const status = STATUSES.includes(req.query.status) ? req.query.status : "";
    const filter = status ? { $and: [...(base.$and || []), { status }] } : base;
    const limit = PAGE_SIZES.includes(Number(req.query.limit)) ? Number(req.query.limit) : 20;
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));

    const [total, items, byStatus, countries] = await Promise.all([
      ClinicListing.countDocuments(filter),
      ClinicListing.find(filter)
        .select("clinicName contactPerson email phoneCode phone country countryIso clinicType status createdAt doctorUpdatedAt submittedByDoctorId")
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ClinicListing.aggregate([{ $match: base }, { $group: { _id: "$status", n: { $sum: 1 } } }]),
      ClinicListing.distinct("country"),
    ]);
    const counts = { all: 0, new: 0, contacted: 0, approved: 0, closed: 0 };
    for (const row of byStatus) {
      counts.all += row.n;
      if (STATUSES.includes(row._id)) counts[row._id] = row.n;
    }
    const dupes = await duplicateCounts(items);
    return res.json({
      items: items.map((i) => ({ ...i, duplicateCount: dupes.get(String(i._id)) || 1 })),
      total,
      page,
      limit,
      counts,
      countries: countries.filter(Boolean).sort((a, b) => a.localeCompare(b)),
      clinicTypes: CLINIC_TYPES,
    });
  } catch (error) {
    console.error("getClinicListings error:", error);
    res.status(500).json({ msg: "Failed to fetch clinic listings" });
  }
});

// GET /api/admin/clinic-listings/export.csv — the filtered list as CSV (same filters as the list).
const csvCell = (value) => {
  let cell = value === undefined || value === null ? "" : String(value);
  // Spreadsheet formula guard: a cell must never start a formula.
  if (/^[=+\-@\t\r]/.test(cell)) cell = `'${cell}`;
  return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
};
router.get("/export.csv", verifyAdminToken, adminOnly, async (req, res) => {
  try {
    const base = await listFilter(req.query);
    const status = STATUSES.includes(req.query.status) ? req.query.status : "";
    const filter = status ? { $and: [...(base.$and || []), { status }] } : base;
    const rows = await ClinicListing.find(filter).populate("submittedByDoctorId", "name email").sort({ createdAt: -1 }).limit(5000).lean();
    const header = ["Submitted", "Status", "Clinic name", "Clinic type", "Services", "Website", "Contact person", "Email", "Phone",
      "Country", "State", "City", "ZIP", "Address", "Additional information", "Doctor", "Doctor email"];
    const lines = [header, ...rows.map((r) => [
      r.createdAt ? new Date(r.createdAt).toISOString() : "", r.status, r.clinicName, r.clinicType, r.services, r.website, r.contactPerson,
      r.email, [r.phoneCode, r.phone].filter(Boolean).join(" "), r.country, r.state, r.city, r.zip, r.address, r.additionalInfo,
      r.submittedByDoctorId?.name, r.submittedByDoctorId?.email,
    ])].map((row) => row.map(csvCell).join(","));
    await recordActivity(req, { action: "ADMIN_CLINIC_LISTINGS_EXPORTED", resource: "ClinicListing", details: { rows: rows.length } });
    res.set("Content-Type", "text/csv; charset=utf-8");
    res.set("Content-Disposition", `attachment; filename="clinic-listings-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.set("Cache-Control", "no-store");
    return res.send(`﻿${lines.join("\r\n")}\r\n`);
  } catch (error) {
    console.error("exportClinicListings error:", error);
    res.status(500).json({ msg: "Could not export clinic listings" });
  }
});

// GET /api/admin/clinic-listings/:id — one listing, with the submitting doctor and their enrollment.
router.get("/:id", verifyAdminToken, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ msg: "Clinic listing not found" });
    const listing = await ClinicListing.findById(req.params.id)
      .populate("submittedByDoctorId", "name email doctorId")
      .populate("statusUpdatedBy", "name email")
      .lean();
    if (!listing) return res.status(404).json({ msg: "Clinic listing not found" });
    const doctorAccount = listing.submittedByDoctorId?._id;
    const enrollment = doctorAccount
      ? await Enrollment.findOne({ doctorId: doctorAccount }).select("_id firstName surname email specialization city state country").lean()
      : null;
    const sameName = doctorAccount
      ? (await ClinicListing.find({ submittedByDoctorId: doctorAccount }).select("clinicName").lean())
        .filter((l) => clinicNameKey(l.clinicName) === clinicNameKey(listing.clinicName)).length
      : 1;
    return res.json({ listing: { ...listing, duplicateCount: sameName || 1 }, enrollment });
  } catch (error) {
    console.error("getClinicListing error:", error);
    res.status(500).json({ msg: "Failed to fetch the clinic listing" });
  }
});

// PATCH /api/admin/clinic-listings/:id { status?, internalNote? }
router.patch("/:id", verifyAdminToken, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ msg: "Clinic listing not found" });
    const { status, internalNote } = req.body || {};
    const errors = {};
    if (status !== undefined && !STATUSES.includes(status)) errors.status = "Choose New, Contacted, Approved or Closed.";
    if (internalNote !== undefined && (typeof internalNote !== "string" || [...internalNote.trim()].length > NOTE_MAX)) {
      errors.internalNote = `The note can be up to ${NOTE_MAX} characters.`;
    }
    if (status === undefined && internalNote === undefined) errors.status = "Nothing to save.";
    if (Object.keys(errors).length) return res.status(400).json({ msg: Object.values(errors)[0], errors });

    const listing = await ClinicListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ msg: "Clinic listing not found" });
    const before = { status: listing.status, note: listing.internalNote || "" };
    if (status !== undefined) listing.status = status;
    if (internalNote !== undefined) listing.internalNote = internalNote.trim();
    listing.statusUpdatedAt = new Date();
    if (mongoose.isValidObjectId(req.user?.id)) listing.statusUpdatedBy = req.user.id;
    await listing.save();
    await recordActivity(req, {
      action: "ADMIN_CLINIC_LISTING_UPDATED",
      resource: "ClinicListing",
      resourceId: req.params.id,
      userId: req.user?.id,
      userEmail: req.user?.email || "",
      userRole: req.user?.role || "admin",
      details: { fromStatus: before.status, toStatus: listing.status, noteChanged: before.note !== listing.internalNote },
    });
    const saved = await ClinicListing.findById(listing._id).populate("submittedByDoctorId", "name email doctorId").populate("statusUpdatedBy", "name email").lean();
    return res.json({ msg: "Status saved.", listing: saved });
  } catch (error) {
    console.error("updateClinicListing error:", error);
    res.status(500).json({ msg: "Could not save the status" });
  }
});

module.exports = router;
