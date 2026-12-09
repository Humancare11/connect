// The API for the doctor enrollment wizard browser tests: the REAL /api/doctor router (real token check, validation and
// saving) over the LOCAL MongoDB. Refuses to start unless the database is on this machine. Mail functions are replaced,
// uploads never reach S3 (the browser test answers the upload calls itself), and every record carries MARKER and is removed.
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, "..", "..", "..", "..", "backend");
const requireBackend = createRequire(path.join(backendRoot, "package.json"));

export const MARKER = "@e2e-wizard.test";
const LOCAL_URI = process.env.E2E_MONGO_URI || "mongodb://127.0.0.1:27017/hcc_local";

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

  const mailer = load("utils/sendEmail.js");
  for (const name of Object.keys(mailer)) if (typeof mailer[name] === "function") mailer[name] = async () => {};

  await mongoose.connect(LOCAL_URI, { serverSelectionTimeoutMS: 4000 });
  if (!["127.0.0.1", "localhost"].includes(mongoose.connection.host)) throw new Error("refusing to run: the connection is not local");

  const Doctor = load("models/Doctor.js");
  const Enrollment = load("models/Enrollment.js");
  const Session = load("models/Session.js");
  const AdminNotification = load("models/AdminNotification.js");
  const { signAccessToken } = load("middleware/verifyToken.js");
  const { uploadToken } = load("utils/doctorDocuments.js");

  const emailRe = new RegExp(`${MARKER.replace(".", "\.")}$`);
  const cleanup = async () => {
    const doctors = await Doctor.find({ email: emailRe }).select("_id").lean();
    const ids = doctors.map((d) => d._id);
    const enrollments = await Enrollment.find({ doctorId: { $in: ids } }).select("_id").lean();
    await AdminNotification.deleteMany({ refId: { $in: enrollments.map((e) => String(e._id)) } });
    await Enrollment.deleteMany({ doctorId: { $in: ids } });
    await Session.deleteMany({ userId: { $in: ids.map(String) } });
    await Doctor.deleteMany({ _id: { $in: ids } });
  };
  await cleanup();

  let seq = 0;
  // A new doctor account with a minimal enrollment, as registration leaves it.
  const makeDoctor = async (enrollment = {}) => {
    const n = ++seq;
    const doctor = await Doctor.create({ name: "Test Doctor", email: `wiz${n}-${Date.now().toString(36)}${MARKER}`, password: "Placeholder1!" });
    await Enrollment.create({ doctorId: doctor._id, firstName: "Test", surname: "Doctor", email: doctor.email, approvalStatus: "pending", formCompleted: false, ...enrollment });
    const session = await Session.create({ userId: String(doctor._id), role: "doctor", expiresAt: new Date(Date.now() + 3600e3) });
    const token = signAccessToken({ _id: doctor._id, id: doctor._id, email: doctor.email, role: "doctor" }, session._id);
    return { doctorId: String(doctor._id), token };
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/doctor", load("routes/doctorAuth.js"));
  app.use("/api", (req, res) => res.json(/unread-count/.test(req.path) ? { count: 0 } : []));
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    url: `http://127.0.0.1:${server.address().port}`,
    makeDoctor,
    uploadToken,
    Enrollment,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await cleanup();
      await mongoose.disconnect();
    },
  };
}
