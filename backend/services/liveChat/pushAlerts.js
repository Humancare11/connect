// Phone alerts for the admin mobile app (Firebase Cloud Messaging).
//
// The web dashboard is told about chats over the /livechat-admin socket. This module runs AFTER that emit, never
// instead of it, and only looks at three events:
//
//   chat:new      a patient started a chat with the AI          -> "New chat"
//   queue:new     a patient asked for a live agent              -> "Waiting for an agent"
//   chat:message  a patient wrote (not a note, not an AI line)  -> "New message"
//
// Like the web's browser notifications (liveChatNotify.js), an alert never carries message text or health details:
// only the patient's first name and what kind of event it was. It does nothing at all when Firebase is not configured
// (FIREBASE_* env, see config/firebaseAdmin.js) or no agent registered a phone, and it never throws into the caller.
//
// Who gets what:
//   chat:new, queue:new  every agent phone that keeps that alert on
//   chat:message         the agent holding the chat; nobody holds it and it is (was) a live chat -> every agent phone;
//                        an AI chat -> only phones that turned "AI chat messages" on (off by default)
// Only users who are still admin or superadmin and not disabled are alerted.
const TOKEN_RE = /^[A-Za-z0-9_:\-.]{20,4096}$/;
const PLATFORMS = ["android", "ios"];
const PREF_KEYS = ["newChat", "queue", "messages", "aiMessages"];
const DEFAULT_PREFS = { newChat: true, queue: true, messages: true, aiMessages: false };
const MAX_DEVICES_PER_USER = 10;
// One "New message" alert per chat per phone in this window; later ones in the window are dropped (the phone already
// shows one for that chat, and the app shows the rest when opened).
const MESSAGE_GAP_MS = 15_000;

class PushError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const who = (name) => String(name || "").trim().slice(0, 40) || "A patient";

// The alert an event turns into, or null.
function alertFor(event, payload = {}) {
  const conversationId = String(payload.conversationId || "");
  if (!conversationId) return null;
  const everLive = Boolean(payload.everLive);
  if (event === "chat:new") {
    if (payload.mode !== "ai") return null; // a chat an admin started is not news to the admins
    return { kind: "newChat", pref: "newChat", title: "New chat", body: `${who(payload.name)} started a chat`, conversationId, everLive, to: "all" };
  }
  if (event === "queue:new") {
    return { kind: "queue", pref: "queue", title: "Waiting for an agent", body: `${who(payload.name)} asked for a live agent`, conversationId, everLive: true, to: "all" };
  }
  if (event === "chat:message") {
    const m = payload.message || {};
    if (m.sender !== "patient" || m.internal) return null;
    const base = { kind: "message", title: "New message", body: `${who(payload.name)} sent a message`, conversationId, everLive };
    if (payload.assigneeId) return { ...base, pref: "messages", to: String(payload.assigneeId) };
    if (everLive) return { ...base, pref: "messages", to: "all" };
    return { ...base, pref: "aiMessages", to: "all" };
  }
  return null;
}

function cleanPrefs(raw) {
  const prefs = { ...DEFAULT_PREFS };
  if (raw && typeof raw === "object") {
    for (const key of PREF_KEYS) if (typeof raw[key] === "boolean") prefs[key] = raw[key];
  }
  return prefs;
}

const prefOn = (device, pref) => {
  const value = device.prefs?.[pref];
  return typeof value === "boolean" ? value : DEFAULT_PREFS[pref];
};

// ── Default stores (Mongo / Firebase). Tests inject their own. ─────────────────

function createMongoDeviceStore() {
  const model = () => require("../../models/LcAgentDevice");
  return {
    async upsert({ userId, token, platform, prefs }) {
      const LcAgentDevice = model();
      await LcAgentDevice.updateOne(
        { token },
        { $set: { userId, platform, prefs, lastSeenAt: new Date() } },
        { upsert: true }
      );
      // Keep the newest few phones per agent.
      const extra = await LcAgentDevice.find({ userId }).sort({ lastSeenAt: -1 }).skip(MAX_DEVICES_PER_USER).select("_id").lean();
      if (extra.length) await LcAgentDevice.deleteMany({ _id: { $in: extra.map((d) => d._id) } });
    },
    async remove({ userId, token }) {
      const result = await model().deleteOne({ userId, token });
      return result.deletedCount || 0;
    },
    async find({ userId } = {}) {
      return model().find(userId ? { userId } : {}).lean();
    },
    async removeTokens(tokens) {
      if (tokens.length) await model().deleteMany({ token: { $in: tokens } });
    },
  };
}

// The user ids (from the list) that may still use live chat right now.
async function activeAgentIds(userIds) {
  const mongoose = require("mongoose");
  const User = require("../../models/User");
  const { LIVE_CHAT_AGENT_ROLES } = require("../../middleware/verifyToken");
  const ids = userIds.filter((id) => mongoose.isValidObjectId(id));
  if (!ids.length) return new Set();
  const rows = await User.find({ _id: { $in: ids }, role: { $in: LIVE_CHAT_AGENT_ROLES }, accountDisabled: { $ne: true } })
    .select("_id")
    .lean();
  return new Set(rows.map((r) => String(r._id)));
}

const INVALID_TOKEN_CODES = new Set(["messaging/invalid-registration-token", "messaging/registration-token-not-registered"]);

// Sends one alert to many phones. Returns the tokens Firebase called invalid, or null when Firebase is not configured.
async function sendWithFirebase({ tokens, title, body, data, tag }) {
  const { admin, getFirebaseApp } = require("../../config/firebaseAdmin");
  if (!getFirebaseApp()) return null;
  const response = await admin.messaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data,
    android: { priority: "high", notification: { channelId: "livechat_alerts", tag, sound: "default" } },
    apns: { payload: { aps: { sound: "default", "thread-id": tag } } },
  });
  const invalid = [];
  response.responses.forEach((result, i) => {
    if (!result.success && INVALID_TOKEN_CODES.has(result.error?.code)) invalid.push(tokens[i]);
  });
  return invalid;
}

// ── Service ────────────────────────────────────────────────────────────────────

function createPushAlerts({ store = createMongoDeviceStore(), send = sendWithFirebase, allowedUsers = activeAgentIds, now = () => Date.now(), log = console } = {}) {
  const lastMessageAlert = new Map(); // `${token}|${conversationId}` -> time

  function recentlyAlerted(token, conversationId) {
    const key = `${token}|${conversationId}`;
    const t = now();
    const last = lastMessageAlert.get(key);
    if (last && t - last < MESSAGE_GAP_MS) return true;
    lastMessageAlert.set(key, t);
    if (lastMessageAlert.size > 2000) {
      for (const [k, at] of lastMessageAlert) if (t - at >= MESSAGE_GAP_MS) lastMessageAlert.delete(k);
    }
    return false;
  }

  async function deliver(alert) {
    const devices = await store.find(alert.to === "all" ? {} : { userId: alert.to });
    const wanted = devices.filter((d) => prefOn(d, alert.pref));
    if (!wanted.length) return { sent: 0 };
    const allowed = await allowedUsers([...new Set(wanted.map((d) => String(d.userId)))]);
    let targets = wanted.filter((d) => allowed.has(String(d.userId)));
    if (alert.kind === "message") targets = targets.filter((d) => !recentlyAlerted(d.token, alert.conversationId));
    if (!targets.length) return { sent: 0 };
    const tokens = targets.map((d) => d.token);
    const invalid = await send({
      tokens,
      title: alert.title,
      body: alert.body,
      tag: `lc-${alert.conversationId}`,
      data: { kind: alert.kind, conversationId: alert.conversationId, everLive: String(alert.everLive) },
    });
    if (invalid === null) return { sent: 0, disabled: true };
    if (invalid.length) await store.removeTokens(invalid);
    return { sent: tokens.length - invalid.length };
  }

  // Called with every agent event. Never throws; resolves to what happened (tests read it).
  async function handle(event, payload) {
    try {
      const alert = alertFor(event, payload);
      if (!alert) return { sent: 0 };
      return await deliver(alert);
    } catch (err) {
      // Names only: the payload may hold patient data.
      log.error?.(`[livechat] phone alert failed: ${err?.name || "Error"}: ${String(err?.message || "").slice(0, 160)}`);
      return { sent: 0, failed: true };
    }
  }

  async function register(actor, body = {}) {
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!TOKEN_RE.test(token)) throw new PushError(400, "invalid_token");
    const platform = PLATFORMS.includes(body.platform) ? body.platform : "android";
    const prefs = cleanPrefs(body.prefs);
    await store.upsert({ userId: String(actor.id), token, platform, prefs });
    return { ok: true, prefs };
  }

  async function unregister(actor, body = {}) {
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!TOKEN_RE.test(token)) throw new PushError(400, "invalid_token");
    const removed = await store.remove({ userId: String(actor.id), token });
    return { ok: true, removed: removed > 0 };
  }

  return { handle, register, unregister };
}

module.exports = { createPushAlerts, createMongoDeviceStore, alertFor, cleanPrefs, PushError, DEFAULT_PREFS, MESSAGE_GAP_MS };
