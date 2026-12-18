const mongoose = require("mongoose");

// One webhook event for one partner: the durable send queue and the Super Admin delivery log in one row
// (services/whiteLabel/webhookService.js). `payload` is the exact JSON that is signed and sent; it holds ids, the
// partner's customer id and policy number, the event, a status and timestamps, never health data (no problem text,
// diagnosis, prescription or document contents), so keeping it here is safe. Rows are removed after 90 days.
const STATUSES = ["pending", "sending", "sent", "failed"];

const whiteLabelWebhookDeliverySchema = new mongoose.Schema(
  {
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Partner", required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", default: null },
    event: { type: String, required: true },
    // Sent as X-Humancare-Event-Id and as payload.id, the same on every attempt, so the partner can drop duplicates.
    eventId: { type: String, required: true, unique: true },
    payload: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: "pending" },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    // While "sending": when another worker may take the row over (a crashed send is retried).
    lockedUntil: { type: Date, default: null },
    lastAttemptAt: { type: Date, default: null },
    lastResponseCode: { type: Number, default: null },
    // A short error code (timeout, destination_not_public, http_500, ...), never a response body.
    lastError: { type: String, default: "" },
    sentAt: { type: Date, default: null },
    resends: { type: Number, default: 0 },
  },
  { timestamps: true }
);

whiteLabelWebhookDeliverySchema.index({ status: 1, nextAttemptAt: 1 });
whiteLabelWebhookDeliverySchema.index({ partner: 1, createdAt: -1 });
whiteLabelWebhookDeliverySchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 });

module.exports = mongoose.model("WhiteLabelWebhookDelivery", whiteLabelWebhookDeliverySchema);
module.exports.STATUSES = STATUSES;
