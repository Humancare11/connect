// Phase 5: webhooks to the partner. Settings and secret, the queue, signing, retries with backoff, the delivery log and
// resend, no health data in the payload, and that sending never blocks the booking action.
process.env.STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "sk_test_dummy_not_used";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const mongoose = require("mongoose");
const kit = require("./helpers/whiteLabelKit");
const Partner = require("../models/Partner");
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const WhiteLabelWebhookDelivery = require("../models/WhiteLabelWebhookDelivery");
const webhooks = require("../services/whiteLabel/webhookService");
const { sanitizeSettings } = require("../services/whiteLabel/partnerConfig");
const { syncBooking, documentsReady } = require("../services/whiteLabel/bookingSync");

const ALL_EVENTS = [
  "booking.created",
  "appointment.assigned",
  "appointment.confirmed",
  "appointment.rescheduled",
  "appointment.cancelled",
  "appointment.completed",
  "documents.ready",
];

let env, admin, partner, secret;

const eventually = async (check, ms = 3000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await check();
    if (value || Date.now() > end) return value;
    await new Promise((r) => setTimeout(r, 25));
  }
};
// The job works on every due row; tests that run it start from an empty queue.
const onlyThis = (id) => WhiteLabelWebhookDelivery.deleteMany({ _id: { $ne: id } });

// A partner-side receiver: records every call and answers with the next status in `answers` (default 200).
function receiver(answers = []) {
  const calls = [];
  const post = async (url, body, { headers, timeoutMs }) => {
    calls.push({ url, body, headers, timeoutMs });
    const next = answers.length ? answers.shift() : 200;
    if (next instanceof Error) throw next;
    return { status: next, body: "" };
  };
  return { calls, post };
}

const adminCall = (method, path, body) => kit.call(env.base, method, `/api/superadmin/white-label${path}`, { token: admin, body });

async function coveredAppointment(p = partner, over = {}) {
  const user = await User.create({
    name: "Webhook Customer",
    email: `${crypto.randomUUID()}@wl.humancareconnect.invalid`,
    password: "",
    role: "user",
    partner: p._id,
    externalId: `ext-${crypto.randomUUID().slice(0, 8)}`,
    whiteLabel: { policyNumber: "POL-123" },
  });
  return Appointment.create({
    patientId: user._id,
    doctorId: null,
    date: "2026-12-20",
    time: "10:00 AM",
    appointmentDateTimeUtc: new Date("2026-12-20T04:30:00Z"),
    consultationPrice: 0,
    status: "pending",
    problem: "SECRET-PROBLEM chest pain and fever",
    condition: "SECRET-REASON",
    billing: { type: "partner", partner: p._id },
    ...over,
  });
}

before(async () => {
  env = await kit.start();
  process.env.WHITE_LABEL_ENV = "staging";
  await WhiteLabelWebhookDelivery.init();
  admin = await kit.makeAdminToken();
  ({ partner } = await kit.makePartner());
  const saved = await adminCall("PUT", `/partners/${partner._id}`, {
    webhook: { url: "https://hooks.partner.example/humancare", events: ALL_EVENTS },
    sharedDocuments: ["prescription", "certificate"],
  });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const rotated = await adminCall("POST", `/partners/${partner._id}/webhook/rotate-secret`);
  assert.equal(rotated.status, 200);
  secret = rotated.body.secret;
});
after(async () => {
  await env.stop();
});

describe("settings", () => {
  test("the URL must be https and the events known", () => {
    assert.deepEqual(sanitizeSettings({ webhook: { url: "http://x.example/h" } }).errors.length, 1);
    assert.deepEqual(sanitizeSettings({ webhook: { events: ["appointment.confirmed", "drop.tables"] } }).errors.length, 1);
    const ok = sanitizeSettings({ webhook: { url: "https://x.example/h", events: ["appointment.confirmed"] } });
    assert.deepEqual(ok.patch, { "webhook.url": "https://x.example/h", "webhook.events": ["appointment.confirmed"] });
    assert.deepEqual(sanitizeSettings({ webhook: { url: "" } }).patch, { "webhook.url": "" });
  });

  test("the secret is shown once: the settings view only says that one exists", async () => {
    assert.match(secret, /^whsec_[A-Za-z0-9_-]{40,}$/);
    const view = await adminCall("GET", `/partners/${partner._id}`);
    assert.equal(view.body.webhook.hasSecret, true);
    assert.ok(!JSON.stringify(view.body).includes(secret));
    const stored = await Partner.findById(partner._id).lean();
    assert.ok(!JSON.stringify(stored).includes(secret), "stored encrypted");
  });

  test("rotating replaces the secret", async () => {
    const other = (await kit.makePartner()).partner;
    const a = await adminCall("POST", `/partners/${other._id}/webhook/rotate-secret`);
    const b = await adminCall("POST", `/partners/${other._id}/webhook/rotate-secret`);
    assert.notEqual(a.body.secret, b.body.secret);
  });

  test("only a Super Admin can reach the webhook routes", async () => {
    const res = await kit.call(env.base, "POST", `/api/superadmin/white-label/partners/${partner._id}/webhook/rotate-secret`);
    assert.equal(res.status, 401);
  });
});

describe("sending", () => {
  test("signed body with event id, timestamp and HMAC; 5 s timeout; no health data", async () => {
    const appt = await coveredAppointment();
    const r = receiver();
    const row = await webhooks.enqueue("appointment.confirmed", appt._id, {}, { wait: true, post: r.post });
    assert.ok(row);
    assert.equal(r.calls.length, 1);
    const { url, body, headers, timeoutMs } = r.calls[0];
    assert.equal(url, "https://hooks.partner.example/humancare");
    assert.equal(timeoutMs, 5000);
    const json = JSON.parse(body);
    assert.equal(json.event, "appointment.confirmed");
    assert.equal(json.id, headers["X-Humancare-Event-Id"]);
    assert.equal(json.appointment.id, String(appt._id));
    assert.equal(json.appointment.status, "requested");
    assert.equal(json.appointment.scheduledAt, "2026-12-20T04:30:00.000Z");
    assert.equal(json.customer.policyNumber, "POL-123");
    assert.match(json.customer.externalId, /^ext-/);
    assert.equal(json.partner, partner.slug);
    assert.ok(!/SECRET-|chest|fever/i.test(body), "no problem text or reason");

    const expected = crypto.createHmac("sha256", secret).update(`${headers["X-Humancare-Timestamp"]}.${body}`).digest("hex");
    assert.equal(headers["X-Humancare-Signature"], `sha256=${expected}`);
    assert.ok(Math.abs(Number(headers["X-Humancare-Timestamp"]) - Date.now() / 1000) < 60);

    const saved = await WhiteLabelWebhookDelivery.findById(row._id).lean();
    assert.equal(saved.status, "sent");
    assert.equal(saved.lastResponseCode, 200);
  });

  test("not covered, not subscribed or no secret: nothing is queued", async () => {
    const normal = await Appointment.create({ patientId: new mongoose.Types.ObjectId(), doctorId: null, date: "2026-12-20", time: "10:00 AM", consultationPrice: 5 });
    assert.equal(await webhooks.enqueue("appointment.confirmed", normal._id, {}, { wait: true, post: receiver().post }), null);

    const quiet = (await kit.makePartner({ whiteLabel: { webhook: { url: "https://h.example/x", events: ["appointment.completed"] } } })).partner;
    const appt = await coveredAppointment(quiet);
    assert.equal(await webhooks.enqueue("appointment.completed", appt._id, {}, { wait: true, post: receiver().post }), null, "no secret yet");
    await adminCall("POST", `/partners/${quiet._id}/webhook/rotate-secret`);
    assert.equal(await webhooks.enqueue("appointment.confirmed", appt._id, {}, { wait: true, post: receiver().post }), null, "not subscribed");
    assert.ok(await webhooks.enqueue("appointment.completed", appt._id, {}, { wait: true, post: receiver().post }));
    assert.equal(await webhooks.enqueue("made.up", appt._id), null);
  });

  test("documents.ready lists only the document types, and only those the partner may receive", async () => {
    const appt = await coveredAppointment();
    const r = receiver();
    await webhooks.enqueue("documents.ready", appt._id, { types: ["prescription", "consultationReport"] }, { wait: true, post: r.post });
    assert.deepEqual(JSON.parse(r.calls[0].body).documents, { types: ["prescription"] });
    const none = await webhooks.enqueue("documents.ready", appt._id, { types: ["consultationReport"] }, { wait: true, post: r.post });
    assert.equal(none, null);
  });

  test("the booking action never waits for the partner", async () => {
    const appt = await coveredAppointment();
    const hanging = () => new Promise(() => {});
    const started = Date.now();
    const row = await webhooks.enqueue("appointment.cancelled", appt._id, {}, { post: hanging });
    assert.ok(row);
    assert.ok(Date.now() - started < 1000);
    // And syncBooking / documentsReady return without waiting for any send.
    const t2 = Date.now();
    await syncBooking(await Appointment.findById(appt._id), "completed");
    await documentsReady({ appointmentId: appt._id, type: "certificate" });
    assert.ok(Date.now() - t2 < 2000);
    const queued = await eventually(async () => {
      const rows = await WhiteLabelWebhookDelivery.find({ appointment: appt._id }).lean();
      return rows.length === 3 ? rows : null;
    });
    assert.deepEqual((queued || []).map((q) => q.event).sort(), ["appointment.cancelled", "appointment.completed", "documents.ready"]);
  });

  test("a failing partner is retried after 1m, 5m, 30m, 2h, 12h, then marked failed", async () => {
    const appt = await coveredAppointment();
    const r = receiver([500, new Error("timeout"), 503, 500, 500, 502]);
    let clock = Date.now();
    const now = () => clock;
    const row = await webhooks.enqueue("appointment.rescheduled", appt._id, {}, { wait: true, post: r.post, now });
    await onlyThis(row._id);
    const gaps = [];
    for (let i = 0; i < 5; i += 1) {
      const saved = await WhiteLabelWebhookDelivery.findById(row._id).lean();
      assert.equal(saved.status, "pending");
      gaps.push(saved.nextAttemptAt.getTime() - clock);
      // Not due yet: the job leaves it alone.
      assert.equal(await webhooks.runDue({ post: r.post, now }), 0);
      clock = saved.nextAttemptAt.getTime();
      await webhooks.runDue({ post: r.post, now });
    }
    assert.deepEqual(gaps, webhooks.BACKOFF_MS);
    const final = await WhiteLabelWebhookDelivery.findById(row._id).lean();
    assert.equal(final.status, "failed");
    assert.equal(final.attempts, 6);
    assert.equal(final.lastResponseCode, 502);
    assert.equal(final.lastError, "http_502");
    // Every attempt carried the same event id.
    assert.equal(new Set(r.calls.map((c) => c.headers["X-Humancare-Event-Id"])).size, 1);
  });

  test("a send that stopped half way is picked up again", async () => {
    const appt = await coveredAppointment();
    const row = await webhooks.enqueue("appointment.assigned", appt._id, {}, { post: () => new Promise(() => {}) });
    // Let the background send take the row (and hang), then pretend its server died.
    await eventually(async () => (await WhiteLabelWebhookDelivery.findById(row._id).lean()).status === "sending");
    await onlyThis(row._id);
    await WhiteLabelWebhookDelivery.updateOne({ _id: row._id }, { $set: { status: "sending", lockedUntil: new Date(Date.now() - 1000) } });
    const r = receiver();
    await webhooks.runDue({ post: r.post });
    assert.equal((await WhiteLabelWebhookDelivery.findById(row._id).lean()).status, "sent");
  });
});

describe("delivery log and resend", () => {
  test("the log lists the partner's deliveries without the payload; resend sends the same event again", async () => {
    const appt = await coveredAppointment();
    const row = await webhooks.enqueue("appointment.completed", appt._id, {}, { wait: true, post: receiver([404]).post });
    const log = await adminCall("GET", `/partners/${partner._id}/webhook/deliveries?status=pending`);
    assert.equal(log.status, 200);
    const item = log.body.items.find((i) => i.id === String(row._id));
    assert.ok(item);
    assert.equal(item.lastResponseCode, 404);
    assert.equal(item.attempts, 1);
    assert.ok(!("payload" in item));

    // Resend goes through the real sender: safeHttp refuses the partner host here (no DNS in tests), which is recorded.
    const res = await adminCall("POST", `/partners/${partner._id}/webhook/deliveries/${row._id}/resend`);
    assert.equal(res.status, 200, JSON.stringify(res.body));
    const saved = await WhiteLabelWebhookDelivery.findById(row._id).lean();
    assert.equal(saved.resends, 1);
    assert.equal(saved.attempts, 1, "a fresh retry schedule");
    assert.notEqual(saved.lastError, "");
    assert.equal(saved.eventId, row.eventId);
  });

  test("another partner's delivery cannot be resent through this partner", async () => {
    const other = (await kit.makePartner()).partner;
    const appt = await coveredAppointment();
    const row = await webhooks.enqueue("appointment.completed", appt._id, {}, { wait: true, post: receiver([500]).post });
    const res = await adminCall("POST", `/partners/${other._id}/webhook/deliveries/${row._id}/resend`);
    assert.equal(res.status, 409);
  });

  test("safeHttp refuses a private address for a webhook URL", async () => {
    const internal = (await kit.makePartner({ whiteLabel: { webhook: { url: "https://127.0.0.1/hook", events: ["appointment.completed"] } } })).partner;
    await adminCall("POST", `/partners/${internal._id}/webhook/rotate-secret`);
    const appt = await coveredAppointment(internal);
    const row = await webhooks.enqueue("appointment.completed", appt._id, {}, { wait: true });
    const saved = await WhiteLabelWebhookDelivery.findById(row._id).lean();
    assert.equal(saved.lastError, "destination_not_public");
    assert.equal(saved.status, "pending");
  });
});

describe("safeHttp with an address written in the URL", () => {
  const { postJson } = require("../services/whiteLabel/safeHttp");
  for (const url of ["https://127.0.0.1/x", "https://169.254.169.254/latest", "https://10.1.2.3/", "https://[::1]/x", "https://[::ffff:127.0.0.1]/x", "https://0.0.0.0/"]) {
    test(`${url} is refused before connecting`, async () => {
      await assert.rejects(postJson(url, {}, { timeoutMs: 2000 }), { message: "destination_not_public" });
    });
  }
});
