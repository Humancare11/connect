const mongoose = require("mongoose");

// The in-app bell for a white label patient: one row per change to one of their covered bookings. Written only by
// services/whiteLabel/bookingSync.js and read only through /api/white-label/notifications (always filtered by the
// signed-in user and partner). The text is fixed wording plus a doctor name and a time; it never holds the problem
// description or any other health detail.
const TYPES = ["received", "assigned", "confirmed", "rescheduled", "completed", "cancelled", "documents"];

const whiteLabelNotificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    partner: { type: mongoose.Schema.Types.ObjectId, ref: "Partner", required: true },
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: "Appointment", required: true },
    type: { type: String, enum: TYPES, required: true },
    text: { type: String, required: true, maxlength: 300 },
    readAt: { type: Date, default: null },
    // Kept for a year, then removed by the TTL index below.
    expiresAt: { type: Date, default: () => new Date(Date.now() + 365 * 24 * 3600 * 1000) },
  },
  { timestamps: true }
);

whiteLabelNotificationSchema.index({ user: 1, partner: 1, createdAt: -1 });
whiteLabelNotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("WhiteLabelNotification", whiteLabelNotificationSchema);
module.exports.TYPES = TYPES;
