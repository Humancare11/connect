// Phone alerts for the admin mobile app (Firebase Cloud Messaging).
//
// The web dashboard is told about chats over the /livechat-admin socket. This module runs AFTER that emit, never
// instead of it, and only looks at these events:
//
//   chat:new           a patient started a chat with the AI          -> "New chat"             + voice "AI chat started"
//   queue:new          a patient asked for a live agent              -> "Waiting for an agent" + voice "Patient wants a live agent"
//   chat:message       a patient wrote (not a note, not an AI line)  -> "New message"
//   contact:submitted  a visitor sent the chat contact form          ->                          voice "New chat form submitted"
//   a new website visitor (handleVisitor)                            ->                          voice "New visitor"
//
// The voice is the web's spoken alerts (frontend voiceAlerts.js), always on, so it goes to EVERY registered phone,
// also one whose agent signed out of the app ("voiceOnly": that phone gets the voice only, never names or chat alerts).
// A voice alert is a data-only message: the app speaks the phrase and shows the notification itself.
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
// "New visitor", like the web (visitorSound.js): a visitor not seen in the last 30 minutes, at most one every 10
// seconds, and nobody in the first minute after the server starts (visitors reconnecting are not new).
const VISITOR_SEEN_MS = 30 * 60_000;
const VISITOR_VOICE_GAP_MS = 10_000;
const VISITOR_WARMUP_MS = 60_000;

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
  if (event === "contact:submitted") {
    return payload.visitorId ? { kind: "form", voice: "form", notify: false, conversationId: "", everLive: false, key: String(payload.visitorId), to: "all" } : null;
  }
  const conversationId = String(payload.conversationId || "");
  if (!conversationId) return null;
  const everLive = Boolean(payload.everLive);
  if (event === "chat:new") {
    if (payload.mode !== "ai") return null; // a chat an admin started is not news to the admins
    return { kind: "newChat", pref: "newChat", voice: "ai", title: "New chat", body: `${who(payload.name)} started a chat`, conversationId, everLive, to: "all" };
  }
  if (event === "queue:new") {
    return { kind: "queue", pref: "queue", voice: "queue", title: "Waiting for an agent", body: `${who(payload.name)} asked for a live agent`, conversationId, everLive: true, to: "all" };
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
    async upsert({ userId, token, platform, prefs, voiceOnly = false }) {
      const LcAgentDevice = model();
      await LcAgentDevice.updateOne(
        { token },
        { $set: { userId, platform, prefs, voiceOnly, lastSeenAt: new Date() } },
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
// A voice alert is data-only (the app speaks and shows the notification itself, also when it is closed).
async function sendWithFirebase({ tokens, title, body, data, tag }) {
  const { admin, getFirebaseApp } = require("../../config/firebaseAdmin");
  if (!getFirebaseApp()) return null;
  const message = data.voice
    ? { tokens, data: { ...data, title: title || "", body: body || "", tag }, android: { priority: "high", ttl: 120_000 } }
    : {
        tokens,
        notification: { title, body },
        data,
        android: { priority: "high", notification: { channelId: "livechat_alerts", tag, sound: "default" } },
        apns: { payload: { aps: { sound: "default", "thread-id": tag } } },
      };
  const response = await admin.messaging().sendEachForMulticast(message);
  const invalid = [];
  response.responses.forEach((result, i) => {
    if (!result.success && INVALID_TOKEN_CODES.has(result.error?.code)) invalid.push(tokens[i]);
  });
  return invalid;
}

// ── Service ────────────────────────────────────────────────────────────────────

function createPushAlerts({ store = createMongoDeviceStore(), send = sendWithFirebase, allowedUsers = activeAgentIds, now = () => Date.now(), log = console } = {}) {
  const lastMessageAlert = new Map(); // `${token}|${conversationId}` -> time
  const startedAt = now();
  const visitorsSeen = new Map(); // visitorId -> last time seen
  let lastVisitorVoice = -Infinity;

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

  async function sendBatch(tokens, message) {
    if (!tokens.length) return { sent: 0 };
    const invalid = await send({ tokens, ...message });
    if (invalid === null) return { sent: 0, disabled: true };
    if (invalid.length) await store.removeTokens(invalid);
    return { sent: tokens.length - invalid.length };
  }

  async function deliver(alert) {
    const devices = await store.find(alert.to === "all" ? {} : { userId: alert.to });
    if (!devices.length) return { sent: 0 };
    const allowed = await allowedUsers([...new Set(devices.map((d) => String(d.userId)))]);
    const active = devices.filter((d) => allowed.has(String(d.userId)));
    const tag = `lc-${alert.conversationId || alert.kind}`;
    const data = { kind: alert.kind, conversationId: alert.conversationId, everLive: String(alert.everLive) };

    if (!alert.voice) {
      let targets = active.filter((d) => !d.voiceOnly && prefOn(d, alert.pref));
      if (alert.kind === "message") targets = targets.filter((d) => !recentlyAlerted(d.token, alert.conversationId));
      return sendBatch(targets.map((d) => d.token), { title: alert.title, body: alert.body, tag, data });
    }

    // Voice: every phone. Phones that keep this alert on (and are signed in) also show the notification; the rest
    // only hear the phrase, with no name or chat id.
    const notifying = alert.notify === false ? [] : active.filter((d) => !d.voiceOnly && prefOn(d, alert.pref));
    const voiceOnly = active.filter((d) => !notifying.includes(d));
    const a = await sendBatch(notifying.map((d) => d.token), { title: alert.title, body: alert.body, tag, data: { ...data, voice: alert.voice, notify: "1" } });
    if (a.disabled) return a;
    const b = await sendBatch(voiceOnly.map((d) => d.token), {
      title: "",
      body: "",
      tag: `lc-voice-${alert.voice}`,
      data: { kind: alert.kind, conversationId: "", everLive: "false", voice: alert.voice, notify: "0" },
    });
    if (b.disabled) return b;
    return { sent: a.sent + b.sent };
  }

  // Presence changes (MemoryPresenceStore onChange). A visitor who is new gets the "New visitor" voice.
  async function handleVisitor(type, record) {
    try {
      const visitorId = String(record?.visitorId || "");
      if (!visitorId) return { sent: 0 };
      const t = now();
      for (const [id, at] of visitorsSeen) if (t - at > VISITOR_SEEN_MS) visitorsSeen.delete(id);
      const wasSeen = visitorsSeen.has(visitorId);
      visitorsSeen.set(visitorId, t);
      if (type !== "upsert" || wasSeen || t - startedAt < VISITOR_WARMUP_MS) return { sent: 0 };
      if (t - lastVisitorVoice < VISITOR_VOICE_GAP_MS) return { sent: 0 };
      lastVisitorVoice = t;
      return await deliver({ kind: "visitor", voice: "visitor", notify: false, conversationId: "", everLive: false, to: "all" });
    } catch (err) {
      log.error?.(`[livechat] phone voice alert failed: ${err?.name || "Error"}: ${String(err?.message || "").slice(0, 160)}`);
      return { sent: 0, failed: true };
    }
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
    // voiceOnly: the agent signed out of the app; the phone keeps the spoken alerts only.
    const voiceOnly = body.voiceOnly === true;
    await store.upsert({ userId: String(actor.id), token, platform, prefs, voiceOnly });
    return { ok: true, prefs, voiceOnly };
  }

  async function unregister(actor, body = {}) {
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!TOKEN_RE.test(token)) throw new PushError(400, "invalid_token");
    const removed = await store.remove({ userId: String(actor.id), token });
    return { ok: true, removed: removed > 0 };
  }

  return { handle, handleVisitor, register, unregister };
}

module.exports = {
  createPushAlerts,
  createMongoDeviceStore,
  alertFor,
  cleanPrefs,
  PushError,
  DEFAULT_PREFS,
  MESSAGE_GAP_MS,
  VISITOR_SEEN_MS,
  VISITOR_VOICE_GAP_MS,
  VISITOR_WARMUP_MS,
};
