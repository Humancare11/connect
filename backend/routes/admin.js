const express = require("express");
const router  = express.Router();
const {
  getAdminStats, getAllDoctors, getDoctorById, updateDoctorByAdmin,
  getDoctorDocumentAccessUrl, getDoctorPayoutAccount,
  approveDoctor, rejectDoctor,
  approveDoctorDeleteRequest, rejectDoctorDeleteRequest,
  getAllUsers, deleteUser, approveUserDeleteRequest, rejectUserDeleteRequest,
  getUserDetails, getUserConsultations, forceLogoutUser, disableUser, migrateDoctorIds,
  getApprovedDoctors, getDoctorWorkflowStats, getDoctorPayments, markDoctorPayout, editDoctorPayout,
  processDoctorPayout,
} = require("../controllers/adminController");
const ClinicListing = require("../models/ClinicListing");
const { getDeletionRequests } = require("../controllers/deletionRequestController");
const {
  listIncompleteProfiles, getIncompleteProfile, deleteIncompleteProfile, bulkDeleteIncompleteProfiles,
} = require("../controllers/incompleteProfilesController");
const { verifyAdminToken, adminOnly, superAdminOnly } = require("../middleware/verifyToken");

router.get("/stats", verifyAdminToken, adminOnly, getAdminStats);

router.get("/doctors",                verifyAdminToken, adminOnly, getAllDoctors);
router.get("/approved-doctors",       verifyAdminToken, adminOnly, getApprovedDoctors);
// Super Admin download of doctor data (.xlsx). Must stay above /doctors/:id.
router.use("/doctors", require("./adminDoctorExport"));
router.get("/doctors/:id/documents/:field/access-url", verifyAdminToken, adminOnly, getDoctorDocumentAccessUrl);
router.get("/doctors/:id/payout-account", verifyAdminToken, superAdminOnly, getDoctorPayoutAccount);
router.get("/doctors/:id",            verifyAdminToken, adminOnly, getDoctorById);
router.put("/doctors/:id",            verifyAdminToken, adminOnly, updateDoctorByAdmin);
// "List your clinic" submissions from doctor onboarding (read only).
router.get("/clinic-listings", verifyAdminToken, adminOnly, async (req, res) => {
  try {
    const listings = await ClinicListing.find()
      .populate("submittedByDoctorId", "name email doctorId")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    res.json(listings);
  } catch (error) {
    console.error("getClinicListings error:", error);
    res.status(500).json({ msg: "Failed to fetch clinic listings" });
  }
});
router.get("/doctor-workflow-stats",  verifyAdminToken, adminOnly, getDoctorWorkflowStats);
router.put("/doctors/:id/approve",    verifyAdminToken, adminOnly, approveDoctor);
router.put("/doctors/:id/reject",     verifyAdminToken, adminOnly, rejectDoctor);
router.put("/doctors/:id/delete/approve", verifyAdminToken, adminOnly, approveDoctorDeleteRequest);
router.put("/doctors/:id/delete/reject",  verifyAdminToken, adminOnly, rejectDoctorDeleteRequest);

router.post("/migrate/doctor-ids", verifyAdminToken, adminOnly, migrateDoctorIds);

router.get("/deletion-requests", verifyAdminToken, adminOnly, getDeletionRequests);
router.get("/users",        verifyAdminToken, adminOnly, getAllUsers);
router.get("/users/:id",    verifyAdminToken, adminOnly, getUserDetails);
router.get("/users/:id/consultations", verifyAdminToken, adminOnly, getUserConsultations);
router.post("/users/:id/force-logout", verifyAdminToken, superAdminOnly, forceLogoutUser);
router.put("/users/:id/disable",       verifyAdminToken, superAdminOnly, disableUser);
router.delete("/users/:id", verifyAdminToken, adminOnly, deleteUser);
router.put("/users/:id/delete-request/approve", verifyAdminToken, adminOnly, approveUserDeleteRequest);
router.put("/users/:id/delete-request/reject",  verifyAdminToken, adminOnly, rejectUserDeleteRequest);

// Incomplete Profiles: signups that started but have no account yet. bulk-delete stays above /:id.
router.get("/incomplete-profiles",               verifyAdminToken, adminOnly, listIncompleteProfiles);
router.post("/incomplete-profiles/bulk-delete",  verifyAdminToken, adminOnly, bulkDeleteIncompleteProfiles);
router.get("/incomplete-profiles/:id",           verifyAdminToken, adminOnly, getIncompleteProfile);
router.delete("/incomplete-profiles/:id",        verifyAdminToken, adminOnly, deleteIncompleteProfile);

router.get("/doctor-payments",                  verifyAdminToken, adminOnly,      getDoctorPayments);
router.put("/doctor-payments/:id/mark-paid",    verifyAdminToken, superAdminOnly, markDoctorPayout);
router.put("/doctor-payments/:id",              verifyAdminToken, superAdminOnly, editDoctorPayout);
router.post("/doctor-payments/:id/process-payout", verifyAdminToken, superAdminOnly, processDoctorPayout);

module.exports = router;
