const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const Mailbox = require("../models/Mailbox");
const EmailMessage = require("../models/EmailMessage");
const EmailAttachment = require("../models/EmailAttachment");
const User = require("../models/User");
const adminEmail = require("../routes/adminEmail");

const STATE = { active: false, baseUrl: "", disclosureEnabled: false, disclosureText: "" };

describe("rich-text body through the compose and reply routes", () => {
  let mongod, server, base, gmail, support, priya;
  const store = { async put() {}, async get() { return Buffer.from("x"); }, async remove() {} };
  const fakeAuth = (req, res, next) => { req.user = { id: req.headers["x-test-admin"], role: "admin" }; next(); };

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await Promise.all([Mailbox.init(), EmailMessage.init(), EmailAttachment.init(), User.init()]);
    const app = express();
    app.use(express.json());
    app.use("/api/admin/email", (req, res, next) => adminEmail.create({ guard: [fakeAuth], getGmail: () => gmail, store, trackingState: async () => STATE })(req, res, next));
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}/api/admin/email`;
  });
  after(async () => {
    await new Promise((r) => server.close(r));
    await mongoose.disconnect();
    await mongod.stop();
  });
  beforeEach(async () => {
    await Promise.all([Mailbox.deleteMany({}), EmailMessage.deleteMany({}), User.deleteMany({})]);
    support = await Mailbox.create({ address: "support@humancareconnect.co", displayName: "Support" });
    priya = await User.create({ name: "Priya", email: "p@x.co", role: "admin" });
    gmail = { sent: [], async sendRaw(raw) { this.sent.push(raw.toString()); return { id: `g${this.sent.length}`, threadId: `t${this.sent.length}` }; } };
  });

  const post = async (path, fields) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) if (v !== undefined) fd.set(k, v);
    const res = await fetch(`${base}${path}`, { method: "POST", headers: { "x-test-admin": String(priya._id) }, body: fd });
    return { status: res.status, body: await res.json() };
  };
  const send = (fields) => post("/send", { from: String(support._id), to: "anita@gmail.com", subject: "Hello", clientRequestId: `r${Math.random()}`, ...fields });

  test("compose: HTML + plain-text parts; hostile markup never reaches Gmail", async () => {
    const r = await send({
      body: "ignored plain",
      bodyHtml: `<p>Hi <b>Anita</b><script>alert(1)</script> <a href="javascript:alert(1)" onclick="x()">bad</a> <a href="https://a.com/x">good</a></p><img src=x onerror=alert(1)>`,
    });
    assert.equal(r.status, 201);
    const sent = gmail.sent[0];
    assert.match(sent, /multipart\/alternative/);
    assert.match(sent, /text\/html/);
    assert.doesNotMatch(sent, /<script|onerror|onclick|javascript:/i);
    assert.doesNotMatch(sent, /ignored plain/);
    const row = await EmailMessage.findOne({ direction: "out" });
    assert.match(row.getContent().text, /^Hi Anita bad good \(https:\/\/a\.com\/x\)/);
  });

  test("compose: an empty rich body is refused and nothing is sent", async () => {
    for (const bodyHtml of ["<p></p>", "<p><br></p>", "<p>&nbsp;</p>"]) {
      const r = await send({ bodyHtml, body: "typed in an old client" });
      assert.equal(r.status, 400, bodyHtml);
      assert.match(r.body.msg, /Message is required/);
    }
    assert.equal(gmail.sent.length, 0);
  });

  test("an old client (plain body only) still sends plain text", async () => {
    const r = await send({ body: "Thanks Anita" });
    assert.equal(r.status, 201);
    assert.doesNotMatch(gmail.sent[0], /text\/html/);
  });

  test("reply: threaded, rich body; an empty rich reply gives the claim back", async () => {
    const inbound = new EmailMessage({ mailbox: support._id, direction: "in", status: "received", gmailMessageId: "gi", gmailThreadId: "ti", rfcMessageId: "<i@x>", from: { address: "client@gmail.com" }, to: [{ address: support.address }], subject: "Q", messageDate: new Date() });
    inbound.setContent({ text: "hi", html: "", snippet: "hi" });
    await inbound.save();
    const bad = await post(`/messages/${inbound._id}/reply`, { bodyHtml: "<p><br></p>", clientRequestId: "e1" });
    assert.equal(bad.status, 400);
    assert.equal((await EmailMessage.findById(inbound._id)).repliedAt, null);
    const ok = await post(`/messages/${inbound._id}/reply`, { bodyHtml: "<ul><li>one</li><li>two</li></ul>", clientRequestId: "e2" });
    assert.equal(ok.status, 201);
    assert.match(gmail.sent[0], /^In-Reply-To: <i@x>/m);
    assert.match(gmail.sent[0], /<ul style=/);
    assert.match((await EmailMessage.findOne({ direction: "out" })).getContent().text, /^• one\n• two/);
  });
});
