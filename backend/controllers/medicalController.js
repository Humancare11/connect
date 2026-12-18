const Prescription       = require("../models/Prescription");
const MedicalCertificate = require("../models/MedicalCertificate");
const Appointment        = require("../models/Appointment");
const Enrollment         = require("../models/Enrollment");
const CategoryConsultation = require("../models/CategoryConsultation");
const { recordActivity }       = require("../utils/activityLogger");
const { sendPushToUser }       = require("../utils/pushNotifications");
const MedicalReport            = require("../models/MedicalReport");
const mongoose                 = require("mongoose");
const { createS3PresignedGetUrl } = require("../utils/s3PresignedUrl");
const { serializeReport, logReportAccess } = require("../utils/medicalReportService");
const { encryptPHI } = require("../utils/phiCrypto");
const { UNREADABLE_MESSAGE, tryDecryptPHI } = require("../utils/phiSafeRead");
const { ensureDoctorAppointment } = require("../utils/doctorAppointmentAccess");
const {
  DocumentSignatureError, isDoctorSignatureRequired, snapshotSignature, publicSignatureFields, streamDocumentSignature,
} = require("../utils/documentSignature");
const { loadAppointmentAny, completeLoaded } = require("../utils/appointmentLifecycle");
const { documentsReady } = require("../services/whiteLabel/bookingSync");

const isCancelled = (appointment) => String(appointment?.status || "").toLowerCase() === "cancelled";

// Strips the cipher envelope off a lean-queried document and merges in its
// decrypted PHI fields. Documents created before field-level encryption was
// added have no cipherText, so they fall through to their own (already
// plaintext) fields on `doc` untouched — no migration required for old data.
function withDecryptedFields(doc, fieldNames) {
  if (!doc) return doc;
  const { cipherText, iv, authTag, keyVersion, ...restWithKey } = doc;
  // The signature's S3 key never leaves the server: clients get isSigned and fetch the image via the signature routes.
  const rest = publicSignatureFields(restWithKey);
  if (!cipherText) return rest;
  const result = tryDecryptPHI(doc, "clinical record");
  if (result.unreadable) {
    // Never fail a whole list because of one record: its protected fields are empty and the screens show the message.
    const empty = {};
    for (const field of fieldNames) empty[field] = null;
    return { ...rest, ...empty, unreadable: true, unreadableMessage: UNREADABLE_MESSAGE };
  }
  const decrypted = {};
  for (const field of fieldNames) decrypted[field] = result.data[field];
  return { ...rest, ...decrypted };
}

// Signing on create. By default (REQUIRE_DOCTOR_SIGNATURE not "false") every Prescription / Certificate is signed with
// the doctor's saved signature and the client's `sign` flag is ignored; a doctor with none gets 422 SIGNATURE_REQUIRED
// and nothing is created. With the emergency switch off, only `sign: true` signs (the old optional behaviour).
// Returns { fields } to merge into the new document, or { failed: true } after having sent the error response.
async function signIfRequested(req, res, kind, docId) {
  if (!isDoctorSignatureRequired() && req.body?.sign !== true) return { fields: {} };
  try {
    return { fields: await snapshotSignature({ kind, docId, doctorId: req.user.id }) };
  } catch (err) {
    if (err instanceof DocumentSignatureError) {
      res.status(err.statusCode).json({ msg: err.message, code: err.code });
      return { failed: true };
    }
    throw err;
  }
}

const PRESCRIPTION_PHI_FIELDS = ["diagnosis", "medicines", "instructions", "followUpDate"];
const CERTIFICATE_PHI_FIELDS = ["diagnosis", "recommendation", "restFromDate", "restToDate", "notes"];

// ── Doctor: get all completed consultations (newest to oldest) ───────────────
const getDoctorPatients = async (req, res) => {
  try {
    if (req.user.role !== "doctor") {
      return res.status(403).json({ msg: "Access denied. Doctors only." });
    }

    // Fetch regular appointments
    const appointments = await Appointment.find({
      doctorId: req.user.id,
      status:   { $in: ["complete", "completed"] },
    })
      .populate("patientId", "patientId name email mobile gender dob")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch category consultations (Next Availability appointments)
    // First find the enrollment for this doctor
    const enrollment = await Enrollment.findOne({ doctorId: req.user.id }).select("_id").lean();
    
    let categoryConsultations = [];
    if (enrollment) {
      categoryConsultations = await CategoryConsultation.find({
        assignedDoctorId: enrollment._id,
        status: "Completed",
      })
        .populate("patientId", "patientId name email mobile gender dob")
        .sort({ createdAt: -1 })
        .lean();
    }

    // Combine both appointment types and sort by createdAt (newest to oldest)
    const allAppointments = [...appointments, ...categoryConsultations].sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    // Map each appointment to the expected format
    const result = allAppointments
      .filter(appt => appt.patientId) // Filter out any appointments without patient data
      .map(appt => ({
        patient: appt.patientId,
        appointment: appt,
        totalVisits: 1, // Each entry represents one consultation
      }));

    // Count unique patients for activity logging
    const uniquePatients = new Set(result.map(r => r.patient._id.toString())).size;

    await recordActivity(req, {
      action: "PHI_VIEW_PATIENT_LIST",
      resource: "Appointment",
      details: { 
        patientCount: uniquePatients,
        totalConsultations: result.length 
      },
    });

    res.status(200).json(result);
  } catch (err) {
    console.error("getDoctorPatients error:", err);
    res.status(500).json({ msg: "Failed to fetch patients." });
  }
};

// ── Doctor: get a single patient's appointment history ───────────────────────
const getPatientHistory = async (req, res) => {
  try {
    if (req.user.role !== "doctor") {
      return res.status(403).json({ msg: "Access denied. Doctors only." });
    }

    const { patientId } = req.params;

    // Fetch regular appointments
    const appointments = await Appointment.find({
      doctorId:  req.user.id,
      patientId,
    })
      .populate("patientId", "patientId name email mobile")
      .sort({ createdAt: -1 })
      .lean();

    // Fetch category consultations (Next Availability appointments)
    const enrollment = await Enrollment.findOne({ doctorId: req.user.id }).select("_id specialization qualification clinicName clinicAddress medicalRegistrationNumber medicalCouncilName country").lean();
    
    let categoryConsultations = [];
    if (enrollment) {
      categoryConsultations = await CategoryConsultation.find({
        assignedDoctorId: enrollment._id,
        patientId,
      })
        .populate("patientId", "patientId name email mobile")
        .sort({ createdAt: -1 })
        .lean();
    }

    // Combine both appointment types
    const allAppointments = [...appointments, ...categoryConsultations].sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    const prescriptions = await Prescription.find({
      doctorId:  req.user.id,
      patientId,
    })
      .populate("appointmentId", "date time")
      .sort({ createdAt: -1 })
      .lean();

    const certificates = await MedicalCertificate.find({
      doctorId:  req.user.id,
      patientId,
    })
      .populate("appointmentId", "date time")
      .sort({ createdAt: -1 })
      .lean();

    await recordActivity(req, {
      action: "PHI_VIEW_PATIENT_HISTORY",
      resource: "Appointment",
      patientId,
      details: {
        appointmentCount: allAppointments.length,
        prescriptionCount: prescriptions.length,
        certificateCount: certificates.length,
      },
    });

    res.status(200).json({
      appointments: allAppointments,
      prescriptions: prescriptions.map((p) => withDecryptedFields(p, PRESCRIPTION_PHI_FIELDS)),
      certificates: certificates.map((c) => withDecryptedFields(c, CERTIFICATE_PHI_FIELDS)),
      doctorEnrollment: enrollment || null,
    });
  } catch (err) {
    console.error("getPatientHistory error:", err);
    res.status(500).json({ msg: "Failed to fetch patient history." });
  }
};

// ── Doctor: create prescription ───────────────────────────────────────────────
const createPrescription = async (req, res) => {
  try {
    if (req.user.role !== "doctor") {
      return res.status(403).json({ msg: "Access denied. Doctors only." });
    }

    const { appointmentId, diagnosis, medicines, instructions, followUpDate } = req.body;

    if (!appointmentId || !diagnosis || !String(diagnosis).trim()) {
      return res.status(400).json({ msg: "appointmentId and diagnosis are required." });
    }

    // Confirms this doctor actually has (or was assigned) this appointment,
    // and derives the patient from that verified appointment rather than
    // trusting a client-supplied patientId — otherwise any doctor account
    // could write a prescription for an arbitrary patient it never treated.
    let appointment;
    try {
      appointment = await ensureDoctorAppointment(appointmentId, req.user.id);
    } catch (err) {
      return res.status(err.statusCode || 404).json({ msg: err.message });
    }
    if (isCancelled(appointment)) {
      return res.status(400).json({ msg: "A prescription can't be issued for a cancelled appointment." });
    }
    const patientId = appointment.patientId;

    // Each medicine must at least have a name — anything else (missing
    // name, non-object entries, junk shapes) is rejected here with a clear
    // 400 instead of surfacing as an opaque 500 from the schema validator.
    const rawMedicines = Array.isArray(medicines) ? medicines : [];
    const safeMedicines = [];
    for (const med of rawMedicines) {
      const name = typeof med?.name === "string" ? med.name.trim() : "";
      if (!name) continue;
      safeMedicines.push({
        name,
        dosage: typeof med?.dosage === "string" ? med.dosage.trim().slice(0, 200) : "",
        frequency: typeof med?.frequency === "string" ? med.frequency.trim().slice(0, 200) : "",
        duration: typeof med?.duration === "string" ? med.duration.trim().slice(0, 200) : "",
        notes: typeof med?.notes === "string" ? med.notes.trim().slice(0, 500) : "",
      });
    }
    if (rawMedicines.length && !safeMedicines.length) {
      return res.status(400).json({ msg: "Each medicine must have a name." });
    }

    const cleanDiagnosis = String(diagnosis).trim();
    const cleanInstructions = typeof instructions === "string" ? instructions.trim().slice(0, 2000) : "";
    const cleanFollowUpDate = followUpDate || "";

    const prescriptionId = new mongoose.Types.ObjectId();
    const signed = await signIfRequested(req, res, "prescription", prescriptionId);
    if (signed.failed) return;

    const prescription = await Prescription.create({
      _id: prescriptionId,
      ...signed.fields,
      appointmentId,
      doctorId: req.user.id,
      patientId,
      // PHI at rest: diagnosis/medicines/instructions/followUpDate are only
      // ever stored inside this encrypted blob, never as plaintext fields —
      // see utils/phiCrypto.js and withDecryptedFields() above.
      ...encryptPHI({
        diagnosis: cleanDiagnosis,
        medicines: safeMedicines,
        instructions: cleanInstructions,
        followUpDate: cleanFollowUpDate,
      }),
    });

    // White label: bell item (and partner webhook) for a partner-covered appointment; no-op otherwise.
    void documentsReady({ appointmentId, type: "prescription" });

    // Notify patient in real-time
    const io = req.app.get("io");
    if (io) {
      io.to(`patient_${patientId}`).emit("new-prescription", {
        prescriptionId: prescription._id,
        diagnosis,
        patientId,
      });
    }

    sendPushToUser(patientId, {
      title: "New prescription available",
      body: "Your doctor has issued a new prescription.",
      data: { type: "prescription", recordType: "prescription" },
    });

    await recordActivity(req, {
      action: "PHI_CREATE_PRESCRIPTION",
      resource: "Prescription",
      resourceId: prescription._id,
      patientId,
      // Audit trail records that a prescription was created, not its clinical
      // content — logging the diagnosis text here would defeat encrypting it
      // at rest in the first place.
      details: { appointmentId, signed: !!signed.fields.signatureKey },
    });

    // Only the appointments page asks for this (completeOnSave). Prescriptions
    // saved inside a live video call must not end the call, and a certificate
    // alone never completes an appointment. Already-complete appointments are
    // left alone. A completion failure never undoes the saved prescription.
    let appointmentCompleted = false;
    let completionFailed = false;
    if (req.body.completeOnSave === true && ["assigned", "confirmed"].includes(String(appointment.status || "").toLowerCase())) {
      try {
        const loaded = await loadAppointmentAny(appointmentId);
        if (loaded) {
          const result = await completeLoaded(req.app, loaded);
          appointmentCompleted = !result.alreadyComplete;
        }
      } catch (completeErr) {
        completionFailed = true;
        console.error("createPrescription: auto-complete failed (prescription was saved):", completeErr.message);
      }
    }

    res.status(201).json({
      msg: "Prescription created.",
      prescription: withDecryptedFields(prescription.toObject(), PRESCRIPTION_PHI_FIELDS),
      appointmentCompleted,
      completionFailed,
    });
  } catch (err) {
    console.error("createPrescription error:", err);
    res.status(500).json({ msg: "Failed to create prescription." });
  }
};

// ── Doctor: create medical certificate ───────────────────────────────────────
const createMedicalCertificate = async (req, res) => {
  try {
    if (req.user.role !== "doctor") {
      return res.status(403).json({ msg: "Access denied. Doctors only." });
    }

    const { appointmentId, diagnosis, recommendation, restFromDate, restToDate, notes } = req.body;

    if (!appointmentId || !diagnosis) {
      return res.status(400).json({ msg: "appointmentId and diagnosis are required." });
    }

    // Same ownership check as createPrescription above — the patient is
    // derived from the verified appointment, never trusted from the client.
    let appointment;
    try {
      appointment = await ensureDoctorAppointment(appointmentId, req.user.id);
    } catch (err) {
      return res.status(err.statusCode || 404).json({ msg: err.message });
    }
    if (isCancelled(appointment)) {
      return res.status(400).json({ msg: "A medical certificate can't be issued for a cancelled appointment." });
    }
    const patientId = appointment.patientId;

    const issuedDate = new Date().toISOString().split("T")[0];
    const cleanCert = {
      diagnosis,
      recommendation: recommendation || "",
      restFromDate:   restFromDate   || "",
      restToDate:     restToDate     || "",
      notes:          notes          || "",
    };

    const certificateId = new mongoose.Types.ObjectId();
    const signed = await signIfRequested(req, res, "certificate", certificateId);
    if (signed.failed) return;

    const certificate = await MedicalCertificate.create({
      _id: certificateId,
      ...signed.fields,
      appointmentId,
      doctorId: req.user.id,
      patientId,
      issuedDate,
      // PHI at rest — see the matching comment in createPrescription above.
      ...encryptPHI(cleanCert),
    });

    void documentsReady({ appointmentId, type: "certificate" });

    // Notify patient in real-time
    const io = req.app.get("io");
    if (io) {
      io.to(`patient_${patientId}`).emit("new-certificate", {
        certificateId: certificate._id,
        diagnosis,
        patientId,
      });
    }

    sendPushToUser(patientId, {
      title: "Medical certificate issued",
      body: "Your doctor has issued a new medical certificate.",
      data: { type: "certificate", recordType: "certificate" },
    });

    await recordActivity(req, {
      action: "PHI_CREATE_CERTIFICATE",
      resource: "MedicalCertificate",
      resourceId: certificate._id,
      patientId,
      details: { appointmentId, signed: !!signed.fields.signatureKey },
    });

    res.status(201).json({
      msg: "Medical certificate issued.",
      certificate: withDecryptedFields(certificate.toObject(), CERTIFICATE_PHI_FIELDS),
    });
  } catch (err) {
    console.error("createMedicalCertificate error:", err);
    res.status(500).json({ msg: "Failed to issue certificate." });
  }
};

// ── Patient: get own prescriptions ───────────────────────────────────────────
const getMyPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find({ patientId: req.user.id })
      .populate("patientId",     "patientId name email mobile gender dob")
      .populate("doctorId",      "name email")
      .populate("appointmentId", "date time problem")
      .sort({ createdAt: -1 })
      .lean();

    // Enrich each prescription with the issuing doctor's enrollment details
    const doctorMongoIds = [...new Set(
      prescriptions.map((p) => p.doctorId?._id?.toString()).filter(Boolean)
    )];
    const enrollments = await Enrollment.find({ doctorId: { $in: doctorMongoIds } })
      .select("doctorId specialization qualification clinicName clinicAddress medicalRegistrationNumber medicalCouncilName country")
      .lean();
    const enrollMap = {};
    for (const e of enrollments) enrollMap[e.doctorId.toString()] = e;

    const enriched = prescriptions.map((rx) => ({
      ...withDecryptedFields(rx, PRESCRIPTION_PHI_FIELDS),
      doctorEnrollment: enrollMap[rx.doctorId?._id?.toString()] || null,
    }));

    await recordActivity(req, {
      action: "PHI_VIEW_PRESCRIPTIONS",
      resource: "Prescription",
      patientId: req.user.id,
      details: { count: enriched.length },
    });

    res.status(200).json(enriched);
  } catch (err) {
    console.error("getMyPrescriptions error:", err);
    res.status(500).json({ msg: "Failed to fetch prescriptions." });
  }
};

// ── Patient: get own admin-issued medical reports ────────────────────────────
// Soft-deleted reports are never returned. Voided ones are returned (flagged) so the
// patient sees "Voided" instead of a report silently vanishing. Metadata only; the
// clinical content is in the PDF, fetched through the download route below.
const getMyMedicalReports = async (req, res) => {
  try {
    const reports = await MedicalReport.find({ patientId: req.user.id, isDeleted: { $ne: true } })
      .sort({ reportDate: -1, createdAt: -1 })
      .lean();

    await recordActivity(req, {
      action: "PHI_VIEW_MEDICAL_REPORTS",
      resource: "MedicalReport",
      patientId: req.user.id,
      details: { count: reports.length },
    });

    res.status(200).json(reports.map((r) => serializeReport(r)));
  } catch (err) {
    console.error("getMyMedicalReports error:", err);
    res.status(500).json({ msg: "Failed to fetch medical reports." });
  }
};

// Ownership is part of the query, so another patient's id gets the same 404 as a missing one.
const downloadMyMedicalReport = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ msg: "Report not found." });
    const report = await MedicalReport.findOne({
      _id: req.params.id,
      patientId: req.user.id,
      isDeleted: { $ne: true },
    }).select("pdfKey status reportNumber").lean();
    if (!report) return res.status(404).json({ msg: "Report not found." });
    if (report.status === "voided") return res.status(403).json({ msg: "This report has been voided." });

    const signed = await createS3PresignedGetUrl(report.pdfKey, { expiresIn: 300 });
    await logReportAccess(report._id, req.user, "download");
    await recordActivity(req, {
      action: "PHI_DOWNLOAD_MEDICAL_REPORT",
      resource: "MedicalReport",
      resourceId: report._id,
      patientId: req.user.id,
    });
    res.status(200).json({ url: signed.url, reportNumber: report.reportNumber, expiresAt: signed.expiresAt });
  } catch (err) {
    console.error("downloadMyMedicalReport error:", err);
    res.status(500).json({ msg: "Failed to generate download link." });
  }
};

// ── Patient: get own certificates ────────────────────────────────────────────
const getMyMedicalCertificates = async (req, res) => {
  try {
    const certificates = await MedicalCertificate.find({ patientId: req.user.id })
      .populate("doctorId",      "name email doctorId")
      .populate("appointmentId", "date time problem")
      .sort({ createdAt: -1 })
      .lean();

    // Enrich each certificate with the issuing doctor's enrollment details
    const doctorMongoIds = [...new Set(
      certificates.map((c) => c.doctorId?._id?.toString()).filter(Boolean)
    )];
    const enrollments = await Enrollment.find({ doctorId: { $in: doctorMongoIds } })
      .select("doctorId specialization qualification clinicName clinicAddress medicalRegistrationNumber medicalCouncilName country")
      .lean();
    const enrollMap = {};
    for (const e of enrollments) enrollMap[e.doctorId.toString()] = e;

    const enriched = certificates.map((cert) => ({
      ...withDecryptedFields(cert, CERTIFICATE_PHI_FIELDS),
      doctorEnrollment: enrollMap[cert.doctorId?._id?.toString()] || null,
    }));

    await recordActivity(req, {
      action: "PHI_VIEW_CERTIFICATES",
      resource: "MedicalCertificate",
      patientId: req.user.id,
      details: { count: enriched.length },
    });

    res.status(200).json(enriched);
  } catch (err) {
    console.error("getMyMedicalCertificates error:", err);
    res.status(500).json({ msg: "Failed to fetch medical certificates." });
  }
};

// Signature images: authenticated and scoped per role. Outside the scope = 404.
const doctorScope = (req) => ({ doctorId: req.user.id });
const patientScope = (req) => ({ patientId: req.user.id });
const doctorPrescriptionSignature = streamDocumentSignature(Prescription, doctorScope);
const doctorCertificateSignature = streamDocumentSignature(MedicalCertificate, doctorScope);
const myPrescriptionSignature = streamDocumentSignature(Prescription, patientScope);
const myCertificateSignature = streamDocumentSignature(MedicalCertificate, patientScope);

module.exports = {
  doctorPrescriptionSignature,
  doctorCertificateSignature,
  myPrescriptionSignature,
  myCertificateSignature,
  getDoctorPatients,
  getPatientHistory,
  createPrescription,
  createMedicalCertificate,
  getMyPrescriptions,
  getMyMedicalCertificates,
  getMyMedicalReports,
  downloadMyMedicalReport,
};
