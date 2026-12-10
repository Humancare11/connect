// Creates a doctor account with its minimal enrollment. Used by the signup (routes/doctorAuth.js) and by
// the older /api/auth/doctor-register route, after the email code has been verified.
const Doctor = require("../models/Doctor");
const Enrollment = require("../models/Enrollment");
const { rememberPassword } = require("./passwordPolicy");

const SIGNUP_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isValidSignupEmail = (email) =>
  typeof email === "string" && email.trim().length <= 254 && SIGNUP_EMAIL_RE.test(email.trim());

// `email` must already be lower-cased and trimmed. `profile`: extra, already validated enrollment fields.
async function createDoctorAccount({ name, email, password, profile = {} }) {
  const doctor = await Doctor.create({ name, email, password });
  await rememberPassword({ userId: doctor._id, userType: "doctor", passwordHash: doctor.password });

  // The enrollment exists from the start, so admins can track the doctor immediately.
  const nameParts = name.trim().split(/\s+/);
  const enrollment = await Enrollment.create({
    ...profile,
    doctorId: doctor._id,
    firstName: nameParts[0] || "",
    surname: nameParts.slice(1).join(" ") || "",
    email,
    approvalStatus: "pending",
    formCompleted: false,
    completedSteps: 0,
    currentStep: 1,
    currentStepLabel: "Identity",
    applicationStatus: "Pending",
    pendingRequestType: "new_enrollment",
    profileDeleteRequestStatus: "none",
  });
  return { doctor, enrollment };
}

module.exports = { isValidSignupEmail, createDoctorAccount };
