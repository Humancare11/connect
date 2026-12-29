// The API for the partner dashboard's browser tests: the REAL login, partner and admin case routers over a throwaway
// in-memory MongoDB. Nothing is sent to S3 or by email, and the only database is the mongodb-memory-server started here.
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, "..", "..", "..", "..", "backend");
const requireBackend = createRequire(path.join(backendRoot, "package.json"));
const load = (file) => requireBackend(path.join(backendRoot, file));

for (const k of Object.keys(process.env)) if (/^(MONGO|AWS_|S3_|SMTP|STRIPE|PARTNER_)/.test(k)) delete process.env[k];
Object.assign(process.env, {
  NODE_ENV: "development", JWT_SECRET: "e2e-placeholder-not-a-secret", STRIPE_SECRET_KEY: "sk_test_dummy_not_used",
  AWS_S3_BUCKET: "test-placeholder-bucket", AWS_REGION: "us-east-1", AWS_ACCESS_KEY_ID: "test-placeholder", AWS_SECRET_ACCESS_KEY: "test-placeholder",
});
export const PASSWORD = "Placeholder1!";
const HOUR = 36e5, DAY = 24 * HOUR;

export async function startApiServer() {
  const express = requireBackend("express"), mongoose = requireBackend("mongoose"), cookieParser = requireBackend("cookie-parser"), bcrypt = requireBackend("bcryptjs");
  const { MongoMemoryServer } = requireBackend("mongodb-memory-server");
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(uri)) throw new Error("refusing to run: the test database is not local");
  await mongoose.connect(uri);

  const Appointment = load("models/Appointment.js"), Doctor = load("models/Doctor.js"), Enrollment = load("models/Enrollment.js");
  void Appointment;
  const User = load("models/User.js"), Partner = load("models/Partner.js"), PartnerCase = load("models/PartnerCase.js"), ManualInvoice = load("models/ManualInvoice.js");
  load("utils/uploadStorage.js").storeUploadInS3 = async (file, owner) => ({ key: `${owner.folderKey}/${file.filename}` });
  load("utils/uploadStorage.js").getUploadBuffer = async () => Buffer.from("%PDF-1.4\n%%EOF");
  const mails = [];
  load("utils/sendEmail.js").sendBookingNotificationEmail = async (to, payload) => { mails.push({ to, payload }); };
  const service = load("services/partnerPortal/cases.js"), bills = load("services/partnerPortal/bills.js");
  await Promise.all([PartnerCase.init(), ManualInvoice.init()]);

  const password = await bcrypt.hash(PASSWORD, 8), by = new mongoose.Types.ObjectId();
  const partner = await Partner.create({ partnerCode: "SMP-1", companyName: "Sample Assistance", slug: "sample-assistance", status: "active", contactPersonName: "Meera Nair", contactEmail: "bills@x.example", createdBy: by });
  const other = await Partner.create({ partnerCode: "SMP-2", companyName: "Sample Insurance", slug: "sample-insurance", status: "active", createdBy: by });
  const [meera, , , riya] = (await User.collection.insertMany([
    { name: "Meera Nair", email: "meera@x.example", password, role: "partner", partner: partner._id },
    { name: "Omar Other", email: "other@x.example", password, role: "partner", partner: other._id },
    { name: "Asha Admin", email: "admin@x.example", password, role: "admin" },
    { name: "Riya Shah", email: "super@x.example", password, role: "superadmin" },
  ])).insertedIds ? await User.find({}).sort({ _id: 1 }).lean() : [];
  const doctors = {};
  for (const [name, field, country, languagesKnown] of [["Dr. Anita Rao", "General medicine", "India", ["English", "Hindi"]], ["Dr. John Smith", "Family medicine", "United States", ["English"]], ["Dr. Li Wei", "Travel medicine", "Singapore", ["English", "Chinese"]]]) {
    const d = await Doctor.collection.insertOne({ name, email: `${name.replace(/\W/g, "")}@x.example`.toLowerCase(), password });
    await Enrollment.collection.insertOne({ doctorId: d.insertedId, approvalStatus: "approved", specialization: field, country, languagesKnown, firstName: name.split(" ")[1], surname: name.split(" ")[2] });
    doctors[name] = String(d.insertedId);
  }

  const asPartner = { side: "partner", partnerId: String(partner._id), id: String(meera._id), name: "Meera Nair", role: "partner" };
  const asTeam = { side: "team", id: String(riya._id), name: "Riya Shah", role: "superadmin" };
  let n = 0;
  const STAGES = ["offer", "approved", "ready", "live", "report", "check", "done"];
  // A case on the given step, made with the real rules.
  async function make({ stage = "sent", at = Date.now() + 5 * HOUR, fee = 9000, cost = 5500, doctor = "Dr. Anita Rao", approve, ...form } = {}) {
    n += 1;
    let { view: c } = await service.createCase(asPartner, {
      requestId: `e2e-request-${String(n).padStart(8, "0")}`, name: `Patient ${n}`, gender: "Female", dob: "1980-08-09", phone: "+49 151 0000000", email: "patient@x.example", language: "English",
      service: "teleconsultation", problem: "High fever since Monday", urgency: "routine", country: "IN", state: "Goa", city: "Candolim", address: "Palm Grove Hotel", pharmacy: "", zone: "Asia/Kolkata", at: 0, ref: "", policy: "", note: "", files: [], agree: true, ...form,
    });
    const id = c.id, act = async (who, action, data) => { c = (await service.act(who, id, action, data)).view; };
    const steps = {
      offer: () => act(asTeam, "offer", { doctorId: doctors[doctor], at, fee, cost, place: "City Clinic, 1 Main Street", note: "The doctor speaks English" }),
      approved: () => act(asPartner, "approve", { offer: c.offer.id, limit: approve || fee, ref: "GOP-77" }),
      ready: () => act(asTeam, "open", { videoLink: "https://video.example/room" }),
      live: () => act(asTeam, "start"),
      report: () => act(asTeam, "finish"),
      check: () => act(asTeam, "sign", { found: "A viral fever. The chest is clear and the oxygen level is normal.", advice: "Rest, water, and paracetamol if the fever is above 38.5.", medicines: "Paracetamol 500 mg", rx: "none", paper: [{ key: `partner-cases/team/report-${n}.pdf`, name: "Signed report.pdf" }] }),
      done: () => act(asTeam, "release"),
    };
    if (stage === "cancelled") await act(asPartner, "cancel", { text: "The patient feels better" });
    for (const s of STAGES.slice(0, STAGES.indexOf(stage) + 1)) await steps[s]();
    return id;
  }
  const act = async (side, id, action, data) => (await (action === "bill" ? bills.sendBill(asTeam, id, data) : service.act(side === "team" ? asTeam : asPartner, id, action, data))).view;

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/auth", load("routes/auth.js"));
  app.use("/api/partner", load("routes/partner.js"));
  app.use("/api/doctor", load("routes/doctorAuth.js"));
  app.use("/api/admin/partner-cases", load("routes/adminPartnerCases.js"));
  app.use("/api/admin/manual-invoices", load("routes/manualInvoices.js"));
  app.use("/api/direct-video-room", load("routes/directVideoRoom.js"));
  const live = new Map(); // what server.js shares: who is connected to which room
  app.set("directRoomSockets", live);
  // Everything else the pages ask for (counts, prices...) gets an empty answer.
  app.use("/api", (req, res) => res.json(/unread-count/.test(req.path) ? { count: 0 } : []));
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${server.address().port}`, make, act, mails, partner, other, doctors, PartnerCase, ManualInvoice, Partner, DirectVideoRoom: load("models/DirectVideoRoom.js"), live, HOUR, DAY, ids: { meera: meera._id, riya: riya._id },
    async close() { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongod.stop(); },
  };
}
