// The API for the admin View Profile browser tests: the REAL /api/admin router (real token check, real role guards, real
// controllers) over the LOCAL MongoDB. Refuses to start unless the database is on this machine. Nothing is emailed (the mail
// functions are replaced before the backend loads), the S3 keys are placeholders (links are only signed, never fetched), and
// every record it creates carries the marker below and is removed again.
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, "..", "..", "..", "..", "backend");
const requireBackend = createRequire(path.join(backendRoot, "package.json"));

export const MARKER = "@e2e-profile.test";
const LOCAL_URI = process.env.E2E_MONGO_URI || "mongodb://127.0.0.1:27017/hcc_local";

// Placeholders so the backend modules load. dotenv never overrides these, and nothing else is read from backend/.env.
process.env.JWT_SECRET ||= "e2e-placeholder-not-a-secret";
process.env.STRIPE_SECRET_KEY ||= "sk_test_dummy_not_used";
process.env.EMAIL_SYNC_ENABLED = "false";
for (const key of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "EMAIL_USER", "EMAIL_PASS"]) process.env[key] = "";
process.env.AWS_ACCESS_KEY_ID = "e2e-placeholder";
process.env.AWS_SECRET_ACCESS_KEY = "e2e-placeholder";
process.env.AWS_S3_BUCKET = "e2e-placeholder-bucket";
process.env.AWS_REGION = "us-east-1";
process.env.NODE_ENV = "test";

export async function startApiServer() {
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(LOCAL_URI)) throw new Error("refusing to run: the database is not local");
  const express = requireBackend("express");
  const cookieParser = requireBackend("cookie-parser");
  const mongoose = requireBackend("mongoose");
  const load = (file) => requireBackend(path.join(backendRoot, file));

  // No real mail: replace the senders before any controller destructures them.
  const mailer = load("utils/sendEmail.js");
  const sent = [];
  for (const name of Object.keys(mailer)) if (typeof mailer[name] === "function") mailer[name] = async (...args) => { sent.push({ name, to: args[0] }); };

  await mongoose.connect(LOCAL_URI, { serverSelectionTimeoutMS: 4000 });
  if (!["127.0.0.1", "localhost"].includes(mongoose.connection.host)) throw new Error("refusing to run: the connection is not local");

  const User = load("models/User.js");
  const Doctor = load("models/Doctor.js");
  const Enrollment = load("models/Enrollment.js");
  const ClinicListing = load("models/ClinicListing.js");
  const Session = load("models/Session.js");
  const { signAccessToken } = load("middleware/verifyToken.js");

  const cleanup = async () => {
    const doctors = await Doctor.find({ email: new RegExp(`${MARKER.replace(".", "\\.")}$`) }).select("_id").lean();
    const ids = doctors.map((d) => d._id);
    await ClinicListing.deleteMany({ submittedByDoctorId: { $in: ids } });
    await Enrollment.deleteMany({ doctorId: { $in: ids } });
    await Doctor.deleteMany({ _id: { $in: ids } });
    const users = await User.find({ email: new RegExp(`${MARKER.replace(".", "\\.")}$`) }).select("_id").lean();
    await Session.deleteMany({ userId: { $in: users.map((u) => String(u._id)) } });
    await User.deleteMany({ _id: { $in: users.map((u) => u._id) } });
  };
  await cleanup();

  const tokens = {};
  for (const role of ["admin", "superadmin"]) {
    const user = await User.create({ name: `E2E ${role}`, email: `${role}${MARKER}`, password: "Placeholder1!", role });
    const session = await Session.create({ userId: String(user._id), role, expiresAt: new Date(Date.now() + 3600e3) });
    tokens[role] = signAccessToken(user, session._id);
  }

  let seq = 0;
  // One doctor with an enrollment. `account` is the Doctor account, `data` the Enrollment fields.
  const makeDoctor = async (data = {}, { clinic = false } = {}) => {
    const n = ++seq;
    const doctor = await Doctor.create({ name: `${data.firstName || "Test"} ${data.surname || "Doctor"}`, email: `doc${n}-${Date.now().toString(36)}${MARKER}`, password: "Placeholder1!" });
    const enrollment = await Enrollment.create({ doctorId: doctor._id, email: doctor.email, ...data });
    if (clinic) {
      await ClinicListing.create({ clinicName: "Dalvi Heart Clinic", contactPerson: "P", email: `c${n}${MARKER}`, phone: "1", country: "IN", city: "Pune", address: "A", services: "S", submittedByDoctorId: doctor._id, status: "contacted" });
    }
    return { doctorId: String(doctor._id), enrollmentId: String(enrollment._id) };
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/admin", load("routes/admin.js"));
  app.use("/api", (req, res) => res.json(/unread-count/.test(req.path) ? { count: 0 } : []));
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    tokens,
    sent,
    makeDoctor,
    Enrollment,
    Doctor,
    ClinicListing,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await cleanup();
      await mongoose.disconnect();
    },
  };
}
