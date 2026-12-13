// Webhooks to the partner (Phase 5).
//
// enqueue(event, appointmentId, extra) is called after an appointment change has been saved (bookingSync.js: booking
// received, assigned, confirmed, rescheduled, cancelled, completed; documents ready). It writes one row to the durable
// queue (models/WhiteLabelWebhookDelivery.js) and starts the first send in the background. It never throws and never
// waits for the partner, so a slow or failing partner can never block or fail the booking action.
//
// Sending: POST the JSON payload through safeHttp (https only, public addresses only, no redirects), 5 s timeout.
// Headers:
//   X-Humancare-Event        the event name
//   X-Humancare-Event-Id     the same on every attempt (de-duplication)
//   X-Humancare-Timestamp    unix seconds of this attempt
//   X-Humancare-Signature    "sha256=" + hex HMAC-SHA256(secret, timestamp + "." + rawBody)
// A 2xx answer is success. Anything else is retried after 1m, 5m, 30m, 2h and 12h, then the row is marked failed.
// The Super Admin can resend any row (same event id).
//
// The payload holds our ids, the partner's customer id and policy number, the event, the status and timestamps. No
// health data: no problem text, reason, diagnosis, prescription or document contents. documents.ready lists only the
// document types that are ready, and only types the partner may receive (Partner settings "shared documents").
const crypto = require("crypto");
const Partner = require("../../models/Partner");
const Appointment = require("../../models/Appointment");
const PartnerCase = require("../../models/PartnerCase");
const User = require("../../models/User");
const WhiteLabelWebhookDelivery = require("../../models/WhiteLabelWebhookDelivery");
const { getConfig, WEBHOOK_EVENTS, isWhiteLabelPartner } = require("./partnerConfig");
const { postJson } = require("./safeHttp");
const { encryptPHI, decryptPHI } = require("../../utils/phiCrypto");

const TIMEOUT_MS = 5000;
const BACKOFF_MS = [60e3, 5 * 60e3, 30 * 60e3, 2 * 3600e3, 12 * 3600e3];
const LOCK_MS = 60e3;
const BATCH = 20;

// What the partner sees as the booking's status. Our internal statuses stay internal.
const STATUS_OUT = {
  pending: "requested",
  requested: "requested",
  upcoming: "requested",
  assigned: "assigned",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
};

const iso = (d) => (d ? new Date(d).toISOString() : null);
const sign = (secret, timestamp, body) => crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");

function newSecret() {
  return `whsec_${crypto.randomBytes(32).toString("base64url")}`;
}

function secretOf(partner) {
  const enc = partner?.whiteLabel?.webhook?.secretEnc;
  if (!enc) return "";
  try {
    return decryptPHI(enc)?.secret || "";
  } catch {
    return "";
  }
}

const encryptSecret = (secret) => encryptPHI({ secret });

// The JSON body for one event. Built once, stored on the queue row, signed per attempt.
async function buildPayload({ event, eventId, partner, appointment, extra = {}, now = new Date() }) {
  const [user, partnerCase] = await Promise.all([
    User.findById(appointment.patientId).select("externalId whiteLabel.policyNumber").lean(),
    appointment.billing?.partnerCase ? PartnerCase.findById(appointment.billing.partnerCase).select("caseNumber").lean() : null,
  ]);
  const body = {
    id: eventId,
    event,
    createdAt: now.toISOString(),
    partner: partner.slug,
    customer: {
      externalId: user?.externalId || "",
      policyNumber: user?.whiteLabel?.policyNumber || "",
    },
    appointment: {
      id: String(appointment._id),
      caseNumber: partnerCase?.caseNumber || "",
      status: STATUS_OUT[appointment.status] || "requested",
      consultationType: appointment.consultationType || "video",
      scheduledAt: iso(appointment.appointmentDateTimeUtc),
      bookedAt: iso(appointment.bookedAt || appointment.createdAt),
      updatedAt: iso(appointment.updatedAt) || now.toISOString(),
    },
  };
  if (event === "documents.ready") body.documents = { types: extra.types || [] };
  return JSON.stringify(body);
}

// One attempt for a claimed row. Updates the row with the result.
async function attempt(row, { post = postJson, now = () => Date.now() } = {}) {
  const partner = await Partner.findById(row.partner).select("slug kind whiteLabel").lean();
  const config = partner && isWhiteLabelPartner(partner) ? getConfig(partner) : null;
  const secret = secretOf(partner);
  const url = config?.webhook?.url || "";
  const at = now();
  let code = null;
  let error = "";

  if (!url || !secret) error = !url ? "no_url" : "no_secret";
  else {
    const timestamp = Math.floor(at / 1000);
    try {
      const res = await post(url, row.payload, {
        timeoutMs: TIMEOUT_MS,
        maxBytes: 16 * 1024,
        headers: {
          "User-Agent": "Humancare-Webhooks/1",
          "X-Humancare-Event": row.event,
          "X-Humancare-Event-Id": row.eventId,
          "X-Humancare-Timestamp": String(timestamp),
          "X-Humancare-Signature": `sha256=${sign(secret, timestamp, row.payload)}`,
        },
      });
      code = res.status;
      if (!(code >= 200 && code < 300)) error = `http_${code}`;
    } catch (err) {
      error = String(err?.message || "network_error").slice(0, 60);
    }
  }

  const attempts = row.attempts + 1;
  const update = { attempts, lastAttemptAt: new Date(at), lastResponseCode: code, lastError: error, lockedUntil: null };
  if (!error) Object.assign(update, { status: "sent", sentAt: new Date(at) });
  else if (attempts > BACKOFF_MS.length) update.status = "failed";
  else Object.assign(update, { status: "pending", nextAttemptAt: new Date(at + BACKOFF_MS[attempts - 1]) });
  await WhiteLabelWebhookDelivery.updateOne({ _id: row._id, status: "sending" }, { $set: update });
  return update;
}

// Takes a due row (pending and due, or a send that crashed) so only one worker sends it.
function claim(filter, now) {
  return WhiteLabelWebhookDelivery.findOneAndUpdate(
    {
      ...filter,
      $or: [
        { status: "pending", nextAttemptAt: { $lte: new Date(now) } },
        { status: "sending", lockedUntil: { $lte: new Date(now) } },
      ],
    },
    { $set: { status: "sending", lockedUntil: new Date(now + LOCK_MS) } },
    { sort: { nextAttemptAt: 1 }, returnDocument: "after" }
  ).lean();
}

async function deliver(id, opts = {}) {
  const now = (opts.now || Date.now)();
  const row = await claim({ _id: id }, now);
  if (!row) return null;
  return attempt(row, opts);
}

// The retry job (jobs/whiteLabelWebhookJob.js): every due row, a batch at a time.
async function runDue(opts = {}) {
  let done = 0;
  for (; done < BATCH; done += 1) {
    const row = await claim({}, (opts.now || Date.now)());
    if (!row) break;
    await attempt(row, opts);
  }
  return done;
}

// Never throws. Returns the queue row, or null when nothing is sent (not covered, no URL/secret, not subscribed).
async function enqueue(event, appointmentId, extra = {}, opts = {}) {
  try {
    if (!WEBHOOK_EVENTS.includes(event) || !appointmentId) return null;
    const appointment = await Appointment.findById(appointmentId)
      .select("patientId billing status consultationType appointmentDateTimeUtc bookedAt createdAt updatedAt")
      .lean();
    if (appointment?.billing?.type !== "partner" || !appointment.billing.partner) return null;
    const partner = await Partner.findById(appointment.billing.partner).select("slug kind whiteLabel").lean();
    if (!partner || !isWhiteLabelPartner(partner)) return null;
    const config = getConfig(partner);
    if (!config.webhook.url || !secretOf(partner) || !config.webhook.events.includes(event)) return null;

    let payloadExtra = extra;
    if (event === "documents.ready") {
      // Only the document types this partner may hear about.
      const types = (extra.types || []).filter((t) => config.sharedDocuments.includes(t));
      if (!types.length) return null;
      payloadExtra = { types };
    }

    const eventId = `evt_${crypto.randomUUID()}`;
    const payload = await buildPayload({ event, eventId, partner, appointment, extra: payloadExtra });
    const row = await WhiteLabelWebhookDelivery.create({
      partner: partner._id,
      appointment: appointment._id,
      event,
      eventId,
      payload,
      nextAttemptAt: new Date((opts.now || Date.now)()),
    });
    // First attempt now, in the background. The caller does not wait for it.
    if (opts.wait) await deliver(row._id, opts);
    else setImmediate(() => deliver(row._id, opts).catch((err) => console.error("[whiteLabel] webhook send failed:", err?.name || "Error")));
    return row;
  } catch (err) {
    console.error(`[whiteLabel] webhook enqueue failed (${event}):`, err?.name || "Error");
    return null;
  }
}

// Super Admin "Resend": the same event id and body, sent again now with a fresh retry schedule.
async function resend(partnerId, deliveryId) {
  const row = await WhiteLabelWebhookDelivery.findOneAndUpdate(
    { _id: deliveryId, partner: partnerId, status: { $ne: "sending" } },
    { $set: { status: "pending", attempts: 0, nextAttemptAt: new Date(), lockedUntil: null }, $inc: { resends: 1 } },
    { returnDocument: "after" }
  ).lean();
  if (!row) return null;
  return deliver(row._id);
}

// The booking events bookingSync reports, by its own event names.
const SYNC_EVENT = {
  received: "booking.created",
  assigned: "appointment.assigned",
  confirmed: "appointment.confirmed",
  rescheduled: "appointment.rescheduled",
  cancelled: "appointment.cancelled",
  completed: "appointment.completed",
};

module.exports = {
  enqueue,
  deliver,
  runDue,
  resend,
  sign,
  newSecret,
  encryptSecret,
  buildPayload,
  SYNC_EVENT,
  BACKOFF_MS,
  TIMEOUT_MS,
};
