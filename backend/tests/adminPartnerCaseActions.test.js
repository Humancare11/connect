// What the team can do to a partner case today (/api/admin/partner-cases/*): status steps, doctor, price, notes, messages,
// files, and the refusal for white label cases. Written before the new partner dashboard. In-memory MongoDB only.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { startPartnerApi } = require("./helpers/partnerApi");
const Doctor = require("../models/Doctor");
const PartnerCase = require("../models/PartnerCase");

const STATUSES = ["submitted", "assigned", "in-progress", "completed", "invoiced", "cancelled"];
const ALLOWED = {
  submitted: ["assigned", "cancelled"], assigned: ["in-progress", "cancelled"], "in-progress": ["completed", "cancelled"],
  completed: ["invoiced"], invoiced: [], cancelled: [],
};

describe("admin actions on partner cases today", () => {
  let api, co, admin, doctorId, n = 0;
  before(async () => {
    api = await startPartnerApi();
    co = await api.company("AD-A");
    admin = await api.staff("admin");
    api.keepFile("uploads/a.pdf", co.user);
  });
  after(async () => api.stop());
  beforeEach(async () => {
    await Promise.all([PartnerCase.deleteMany({}), Doctor.deleteMany({})]);
    // Only the name is read by these routes, so the rest of a doctor record is not needed.
    doctorId = (await Doctor.collection.insertOne({ name: "Dr Test", email: "dr@x.example" })).insertedId;
  });

  const url = (path = "") => `/api/admin/partner-cases${path}`;
  const act = (method, path, body, token = admin) => api.call(method, url(path), { token, body });
  const stored = (over = {}) => {
    n += 1;
    return PartnerCase.create({ caseNumber: `HC-ADM-${n}`, partner: co.partner._id, submittedBy: co.user._id, serviceType: "teleconsultation", patient: { name: "Pat", complaint: "x" }, ...over });
  };
  const seenByPartner = async (id) => (await api.call("GET", `/api/partner/cases/${id}`, { token: co.token })).body;

  test("only admin and super admin get in", async () => {
    const { _id } = await stored();
    for (const [method, path, body] of [
      ["GET", ""], ["GET", "/stats"], ["GET", `/${_id}`], ["PATCH", `/${_id}/status`, { status: "cancelled" }], ["PATCH", `/${_id}/assign`, { doctorId }],
      ["PATCH", `/${_id}/billing`, { amountCents: 1 }], ["PATCH", `/${_id}/notes`, { adminNotes: "x" }], ["POST", `/${_id}/messages`, { body: "x" }],
    ]) {
      assert.equal((await api.call(method, url(path), { body })).status, 401, `${method} ${path} with no login`);
      assert.equal((await act(method, path, body, co.token)).status, 403, `${method} ${path} as a partner`);
    }
    assert.equal((await act("GET", "", undefined, await api.staff("superadmin"))).status, 200);
    assert.equal((await PartnerCase.findById(_id)).status, "submitted");
  });

  test("the list is an envelope and stats has every status", async () => {
    await stored();
    const { items, ...rest } = (await act("GET", "")).body;
    assert.equal(items.length, 1);
    assert.deepEqual(rest, { total: 1, page: 1, limit: 25, pages: 1 });
    assert.deepEqual((await act("GET", "/stats")).body, { ...Object.fromEntries(STATUSES.map((s) => [s, 0])), submitted: 1 });
  });

  test("status moves only along the allowed steps", async () => {
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        const { _id } = await stored({ status: from });
        const res = await act("PATCH", `/${_id}/status`, { status: to });
        const ok = ALLOWED[from].includes(to);
        assert.equal(res.status, ok ? 200 : 409, `${from} -> ${to}`);
        assert.equal((await PartnerCase.findById(_id)).status, ok ? to : from);
      }
    }
    assert.equal((await act("PATCH", `/${(await stored())._id}/status`, { status: "nonsense" })).status, 400);
  });

  test("assigning a doctor moves a submitted case to assigned, and the partner sees the doctor's name", async () => {
    const { _id } = await stored();
    const videoLink = "https://meet.example/abc";
    const res = await act("PATCH", `/${_id}/assign`, { doctorId, videoLink });
    assert.equal(res.status, 200, res.text);
    assert.deepEqual([res.body.status, res.body.assignedDoctor.name, res.body.videoLink], ["assigned", "Dr Test", videoLink]);
    const seen = await seenByPartner(_id);
    assert.deepEqual([seen.assignedDoctorName, seen.videoLink, seen.status], ["Dr Test", videoLink, "assigned"]);
  });

  test("assign: no video link for a home visit, and a finished case is refused", async () => {
    const home = await stored({ serviceType: "house-call" });
    assert.equal((await act("PATCH", `/${home._id}/assign`, { doctorId, videoLink: "https://meet.example/x" })).body.videoLink, "");
    for (const status of ["completed", "invoiced", "cancelled"]) {
      assert.equal((await act("PATCH", `/${(await stored({ status }))._id}/assign`, { doctorId })).status, 409, status);
    }
    assert.equal((await act("PATCH", `/${home._id}/assign`, { doctorId: "bad" })).status, 400);
    assert.equal((await act("PATCH", `/${home._id}/assign`, { doctorId: String(new mongoose.Types.ObjectId()) })).status, 404);
  });

  test("billing saves the amount and the partner sees it", async () => {
    const { _id } = await stored({ status: "completed" });
    const res = await act("PATCH", `/${_id}/billing`, { amountCents: 1234.4, currency: "GBP" });
    assert.deepEqual([res.status, res.body.amountCents, res.body.currency], [200, 1234, "gbp"]);
    const seen = await seenByPartner(_id);
    assert.deepEqual([seen.amountCents, seen.currency], [1234, "gbp"]);
    for (const amountCents of [-1, 100000001, "abc", undefined]) {
      assert.equal((await act("PATCH", `/${_id}/billing`, { amountCents })).status, 400, String(amountCents));
    }
  });

  test("notes stay with the team; a reply reaches the partner as Humancare Support", async () => {
    const { _id } = await stored();
    assert.deepEqual((await act("PATCH", `/${_id}/notes`, { adminNotes: "TEAM-ONLY" })).body, { msg: "Notes saved.", adminNotes: "TEAM-ONLY" });
    assert.equal((await act("POST", `/${_id}/messages`, { body: "" })).status, 400);
    assert.equal((await act("POST", `/${_id}/messages`, { body: "We are on it" })).status, 201);
    const seen = await seenByPartner(_id);
    assert.ok(!JSON.stringify(seen).includes("TEAM-ONLY") && !JSON.stringify(seen).includes("Staffname"));
    assert.deepEqual([seen.messages.at(-1).body, seen.messages.at(-1).authorName], ["We are on it", "Humancare Support"]);
  });

  test("a file link is given only for a file saved on the case", async () => {
    const { _id } = await stored({ attachments: [{ name: "a", key: "uploads/a.pdf" }] });
    assert.equal((await act("GET", `/${_id}/attachments/access-url?key=uploads/a.pdf`)).status, 200);
    assert.equal((await act("GET", `/${_id}/attachments/access-url?key=uploads/b.pdf`)).status, 404);
  });

  test("a white label case refuses status and assign, except completed to invoiced", async () => {
    const refused = async (id, action, body) => {
      const res = await act("PATCH", `/${id}/${action}`, body);
      assert.deepEqual([res.status, res.body.code], [409, "white_label_case"], action);
    };
    const wl = await stored({ source: "white-label" });
    await refused(wl._id, "assign", { doctorId });
    await refused(wl._id, "status", { status: "assigned" });
    await refused(wl._id, "status", { status: "cancelled" });
    assert.equal((await PartnerCase.findById(wl._id)).status, "submitted");
    const done = await stored({ source: "white-label", status: "completed" });
    assert.equal((await act("PATCH", `/${done._id}/status`, { status: "invoiced" })).status, 200);
  });

  describe("with the new partner dashboard switched on", () => {
    const old = process.env.PARTNER_PORTAL_V2;
    beforeEach(() => { process.env.PARTNER_PORTAL_V2 = "true"; });
    after(() => { if (old === undefined) delete process.env.PARTNER_PORTAL_V2; else process.env.PARTNER_PORTAL_V2 = old; });
    const tries = () => [["status", { status: "cancelled" }], ["status", { status: "assigned" }], ["status", { status: "invoiced" }], ["assign", { doctorId }], ["billing", { amountCents: 100 }]];
    const same = async (id, run) => {
      const before = await PartnerCase.findById(id).lean();
      await run();
      assert.deepEqual(await PartnerCase.findById(id).lean(), before);
    };

    test("a case that it follows is refused on every step, and nothing changes", async () => {
      const steps = { sent: "submitted", offer: "submitted", approved: "assigned", ready: "assigned", live: "in-progress", report: "completed", check: "completed", done: "completed", billed: "invoiced", paid: "invoiced", cancelled: "cancelled" };
      for (const [stage, status] of Object.entries(steps)) {
        const { _id } = await stored({ status, portal: { stage, rev: 1 } });
        await same(_id, async () => {
          for (const [action, body] of tries()) {
            const res = await act("PATCH", `/${_id}/${action}`, body);
            assert.deepEqual([res.status, res.body.code], [409, "portal_case"], `${stage} ${action}`);
            assert.match(res.body.msg, /new partner dashboard/);
          }
        });
      }
      // Notes and messages of the old page still work.
      const { _id } = await stored({ portal: { stage: "sent" } });
      assert.equal((await act("PATCH", `/${_id}/notes`, { adminNotes: "x" })).status, 200);
      assert.equal((await act("POST", `/${_id}/messages`, { body: "Hello" })).status, 201);
    });

    test("old cases, and cases that the old pages moved on, work as before", async () => {
      const plain = await stored();
      assert.equal((await act("PATCH", `/${plain._id}/assign`, { doctorId })).body.status, "assigned");
      assert.equal((await act("PATCH", `/${plain._id}/billing`, { amountCents: 100 })).status, 200);
      const moved = await stored({ status: "in-progress", portal: { stage: "offer" } });
      assert.equal((await act("PATCH", `/${moved._id}/status`, { status: "completed" })).status, 200);
    });

    test("white label works as before: its own message, billing, and completed to invoiced", async () => {
      const wl = await stored({ source: "white-label", status: "completed" });
      assert.equal((await act("PATCH", `/${wl._id}/assign`, { doctorId })).body.code, "white_label_case");
      assert.equal((await act("PATCH", `/${wl._id}/billing`, { amountCents: 100 })).status, 200);
      assert.equal((await act("PATCH", `/${wl._id}/status`, { status: "invoiced" })).status, 200);
    });

    test("switched off again, the old pages can move any case", async () => {
      process.env.PARTNER_PORTAL_V2 = "";
      const { _id } = await stored({ portal: { stage: "offer" } });
      assert.equal((await act("PATCH", `/${_id}/assign`, { doctorId })).status, 200);
    });
  });
});
