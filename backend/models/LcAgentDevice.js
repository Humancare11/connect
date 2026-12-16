const mongoose = require("mongoose");

// Phones of live chat agents (admin + superadmin) that installed the admin mobile app. Each row holds one Firebase
// Cloud Messaging token, so the server can alert the phone about new chats while the app is closed.
//
// A token belongs to one agent at a time: when another agent signs in on the same phone, the row moves to them.
// Rows are added and removed only by the agent's own app (POST / DELETE /api/admin/livechat/devices); a token that
// Firebase reports as no longer valid is deleted when a push to it fails.
const prefsSchema = new mongoose.Schema(
  {
    newChat: { type: Boolean, default: true }, // a patient started a chat
    queue: { type: Boolean, default: true }, // a patient asked for a live agent
    messages: { type: Boolean, default: true }, // a patient wrote in my chat, or in a chat waiting for an agent
    aiMessages: { type: Boolean, default: false }, // a patient wrote in a chat the AI is handling
  },
  { _id: false }
);

const agentDeviceSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    token: { type: String, required: true, unique: true, maxlength: 4096 },
    platform: { type: String, enum: ["android", "ios"], default: "android" },
    prefs: { type: prefsSchema, default: () => ({}) },
    // The agent signed out of the app: the phone keeps the spoken alerts only (no names, no chat alerts).
    voiceOnly: { type: Boolean, default: false },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LcAgentDevice", agentDeviceSchema);
