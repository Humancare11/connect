// Authenticated access to uploaded files (/api/uploads/...). Moved unchanged from server.js.
const jwt = require("jsonwebtoken");
const Session = require("../models/Session");
const Appointment = require("../models/Appointment");
const ChatMessage = require("../models/ChatMessage");
const EmployeeTask = require("../models/EmployeeTask");
const { verifyToken } = require("./verifyToken");
const { recordActivity } = require("../utils/activityLogger");
const { findUploadInS3, streamUploadFromS3, keyFromStoredValue } = require("../utils/uploadStorage");
const { recordSecurityEvent } = require("../utils/securityMonitor");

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

function mountProtectedUploads(app) {
  app.get(/^\/uploads\/.+$/, (_req, res) => {
    res.status(404).json({ msg: "Direct upload URLs are disabled. Use the authenticated API path." });
  });
  app.get(/^\/api\/uploads\/.+$/, verifyToken, serveProtectedUpload);
}

module.exports = { mountProtectedUploads, serveProtectedUpload, canAccessUpload, uploadAccessPath };
