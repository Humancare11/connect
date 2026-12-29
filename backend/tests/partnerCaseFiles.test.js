// Which files can be on a partner case, and who opens them. The real upload, partner, admin and doctor routes over an
// in-memory MongoDB; the storage is a Map (tests/helpers/partnerApi.js).
const assert = require("node:assert/strict");
const { test, before, after, beforeEach } = require("node:test");
const { startPartnerApi } = require("./helpers/partnerApi");
const uploadStorage = require("../utils/uploadStorage");
const PartnerCase = require("../models/PartnerCase");
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const Session = require("../models/Session");
const { signAccessToken } = require("../middleware/verifyToken");

let api, A, A2, B, admin, patient, customer, doctor, n = 0;
before(async () => {
  process.env.PARTNER_PORTAL_V2 = "true";
  api = await startPartnerApi({ uploads: true });
  A = await api.company("FA");
  A2 = await api.signIn({ name: "Second", role: "partner", partner: A.partner._id });
  B = await api.company("FB");
  admin = await api.staff("admin");
  patient = await api.signIn({ name: "Pat", role: "user" });
  customer = await api.signIn({ name: "Cus Tomer", role: "user", partner: A.partner._id, externalId: "C-1" });
  const { insertedId } = await Doctor.collection.insertOne({ name: "Dr. Li Wei", email: "wei@x.example" });
  const session = await Session.create({ userId: String(insertedId), role: "doctor", expiresAt: new Date(Date.now() + 36e5) });
  doctor = { id: insertedId, token: signAccessToken({ _id: insertedId, role: "doctor" }, session._id) };
});
after(() => api.stop());
beforeEach(() => PartnerCase.deleteMany({}));

const form = () => { const f = new FormData(); f.append("file", new Blob(["some text"], { type: "text/plain" }), "scan.txt"); return f; };
// The two uploads: the old one for everybody, and the one of the new dashboard.
const oldUpload = async (who) => { const r = await api.upload("/api/upload", form(), who.token); assert.equal(r.status, 200, r.text); return r.body.key; };
const newUpload = async (who, side = "partner") => { const r = await api.upload(side === "team" ? "/api/admin/partner-cases/portal/files" : "/api/partner/portal/files", form(), who.token || who); assert.equal(r.status, 201, r.text); return r.body.key; };
// A direct upload: the browser sends the file to the address that the server signed. The owner is in that address.
const directUpload = async (who) => {
  const r = await api.call("POST", "/api/upload/presign", { token: who.token, body: { originalName: "scan.pdf", contentType: "application/pdf", size: 9 } });
  assert.equal(r.status, 200, r.text);
  const meta = (name) => new URL(r.body.uploadUrl).searchParams.get(`x-amz-meta-${name}`);
  api.files.set(r.body.file.key, { Body: Buffer.from("some text"), ContentType: "application/pdf", Metadata: { uploadedby: meta("uploadedby"), uploadedbyrole: meta("uploadedbyrole") } });
  return r.body.file.key;
};
const send = (keys, who = A) => api.call("POST", "/api/partner/cases", { token: who.token, body: { serviceType: "teleconsultation", patient: { name: "Pat One", complaint: "Cough" }, location: { country: "India" }, attachments: keys.map((key) => ({ name: "scan", key })) } });
const link = (id, key, who = A) => api.call("GET", `/api/partner/cases/${id}/attachments/access-url?key=${encodeURIComponent(key)}`, { token: who.token });
const teamLink = (id, key) => api.call("GET", `/api/admin/partner-cases/${id}/attachments/access-url?key=${encodeURIComponent(key)}`, { token: admin });
// A case that is already in the database.
const stored = (keys, more = {}) => PartnerCase.create({ caseNumber: `HC-F-${n += 1}`, partner: A.partner._id, submittedBy: A.user._id, serviceType: "teleconsultation", patient: { name: "Pat", complaint: "x" }, attachments: keys.map((key) => ({ name: "scan", key })), ...more });
// The same file in the new dashboard, for one side.
const portalFile = async (id, side, i = 0) => {
  const base = side === "team" ? "/api/admin/partner-cases/portal" : "/api/partner/portal", token = side === "team" ? admin : A.token;
  const c = await api.call("GET", `${base}/cases/${id}`, { token });
  assert.equal(c.status, 200, c.text);
  return api.call("GET", `${base}/cases/${id}/files/${c.body.docs[i].id}`, { token });
};

test("own files: from both uploads and from a colleague, and everybody on the case opens them", async () => {
  const keys = [await oldUpload(A), await directUpload(A), await oldUpload(A2), await newUpload(A)];
  assert.match(keys[0], /^uploads\//);
  assert.ok(keys[3].startsWith(`partner-cases/${A.partner._id}/`));
  const res = await send(keys);
  assert.equal(res.status, 201, res.text);
  assert.deepEqual(res.body.attachments.map((f) => f.key), keys);
  for (const [i, key] of keys.entries()) {
    assert.equal((await link(res.body._id, key)).status, 200, key);
    assert.equal((await teamLink(res.body._id, key)).status, 200, key);
    for (const side of ["partner", "team"]) assert.equal((await portalFile(res.body._id, side, i)).status, 200, `${side} ${key}`);
  }
  assert.equal((await send([])).status, 201);
});

test("a new case takes no other file, and says which one", async () => {
  const mine = await oldUpload(A);
  const bad = {
    "another company, old upload": await oldUpload(B),
    "another company, new upload": await newUpload(B),
    "a patient": await oldUpload(patient),
    "a white label customer of the same company": await oldUpload(customer),
    "our team": await newUpload(admin, "team"),
    "a made-up name": "uploads/made-up.pdf",
    "a made-up name in the own folder": `partner-cases/${A.partner._id}/made-up.pdf`,
    "a path in the own folder": `partner-cases/${A.partner._id}/../${B.partner._id}/x.pdf`,
    "no key": "",
  };
  api.files.set("invoices/1.pdf", { Body: Buffer.from("x"), Metadata: {} });
  bad["a file with no owner"] = "invoices/1.pdf";
  for (const [what, key] of Object.entries(bad)) {
    const res = await send([mine, key]);
    assert.deepEqual([res.status, res.body.msg], [400, "These files cannot be added: scan. Please upload them again."], what);
  }
  assert.equal(await PartnerCase.countDocuments(), 0);
});

test("an old case: its own files open, and other files that were saved on it do not, on any page", async () => {
  const own = await oldUpload(A), gone = await api.signIn({ name: "Left", role: "partner", partner: A.partner._id });
  const left = await oldUpload(gone);
  await User.deleteOne({ _id: gone.user._id });
  const kept = await stored([own]), byLeft = await stored([left], { submittedBy: gone.user._id });
  for (const [c, key] of [[kept, own], [byLeft, left]]) {
    assert.equal((await link(c._id, key)).status, 200);
    assert.equal((await teamLink(c._id, key)).status, 200);
    for (const side of ["partner", "team"]) assert.equal((await portalFile(c._id, side)).status, 200, side);
  }
  for (const key of [await oldUpload(B), await newUpload(B), await oldUpload(patient), await oldUpload(customer), await newUpload(admin, "team"), "uploads/made-up.pdf"]) {
    const { _id } = await stored([key]);
    assert.equal((await link(_id, key)).status, 404, key);
    assert.equal((await teamLink(_id, key)).status, 404, key);
    for (const side of ["partner", "team"]) assert.equal((await portalFile(_id, side)).status, 404, `${side} ${key}`);
  }
});

test("a file that our team added opens for the partner", async () => {
  const { _id } = await stored([]), key = await newUpload(admin, "team");
  const act = await api.call("POST", `/api/admin/partner-cases/portal/cases/${_id}/act`, { token: admin, body: { action: "addDocs", data: { files: [{ key, name: "plan.txt" }], see: true } } });
  assert.equal(act.status, 200, act.text);
  assert.equal((await link(_id, key)).status, 200);
  assert.equal((await teamLink(_id, key)).status, 200);
  for (const side of ["partner", "team"]) assert.equal((await portalFile(_id, side)).status, 200, side);
});

test("the doctor of the case opens a shared file only when it belongs to the case", async () => {
  const { docId } = require("../services/partnerPortal/view");
  const own = await oldUpload(A), other = await oldUpload(patient);
  const c = await stored([own, other], { portal: { stage: "offer", offer: { id: "o1", doctorId: doctor.id, doctor: "Dr. Li Wei", at: new Date(Date.now() + 36e5), feeCents: 100, share: [own, other] } } });
  const open = (key) => api.call("GET", `/api/partner/doctor/cases/${c._id}/files/${docId(key)}`, { token: doctor.token });
  const res = await open(own);
  assert.deepEqual([res.status, res.text], [200, "some text"]);
  assert.equal((await open(other)).status, 404);
});

test("the storage does not answer: the case is not saved, and the partner can try again", async () => {
  const key = await oldUpload(A), real = uploadStorage.headUploadByKey;
  const answers = async (code) => { uploadStorage.headUploadByKey = async () => { throw Object.assign(new Error("no"), { $metadata: { httpStatusCode: code } }); }; try { return (await send([key])).status; } finally { uploadStorage.headUploadByKey = real; } };
  assert.equal(await answers(500), 503);
  assert.equal(await answers(403), 400); // how some storage says "not there"
  assert.equal(await PartnerCase.countDocuments(), 0);
  assert.equal((await send([key])).status, 201);
});
