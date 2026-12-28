// Phone alerts for the admin mobile app (services/liveChat/pushAlerts.js) and its two routes.
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const http = require("node:http");
const { createPushAlerts, alertFor, cleanPrefs, MESSAGE_GAP_MS, VISITOR_VOICE_GAP_MS, VISITOR_WARMUP_MS } = require("../services/liveChat/pushAlerts");
const routes = require("../routes/adminLiveChat");
const { liveChatAgentOnly } = require("../middleware/verifyToken");

const TOKEN_A = "tokenA_" + "a".repeat(40);
const TOKEN_B = "tokenB_" + "b".repeat(40);
const TOKEN_C = "tokenC_" + "c".repeat(40);

function memoryStore(rows = []) {
  const devices = rows.map((r) => ({ prefs: {}, ...r }));
  return {
    devices,
    async upsert({ userId, token, platform, prefs, voiceOnly = false }) {
      const existing = devices.find((d) => d.token === token);
      if (existing) Object.assign(existing, { userId, platform, prefs, voiceOnly });
      else devices.push({ userId, token, platform, prefs, voiceOnly });
    },
    async remove({ userId, token }) {
      const i = devices.findIndex((d) => d.token === token && d.userId === userId);
      if (i < 0) return 0;
      devices.splice(i, 1);
      return 1;
    },
    async find({ userId } = {}) {
      return devices.filter((d) => !userId || d.userId === userId);
    },
    async removeTokens(tokens) {
      for (const t of tokens) {
        const i = devices.findIndex((d) => d.token === t);
        if (i >= 0) devices.splice(i, 1);
      }
    },
  };
}

function setup({ rows = [], allowed = ["u1", "u2", "u3"], invalid = [], firebase = true, clock = { t: 1_000_000 } } = {}) {
  const store = memoryStore(rows);
  const sent = [];
  const alerts = createPushAlerts({
    store,
    send: async (message) => {
      sent.push(message);
      return firebase ? invalid.filter((t) => message.tokens.includes(t)) : null;
    },
    allowedUsers: async (ids) => new Set(ids.filter((id) => allowed.includes(id))),
    now: () => clock.t,
    log: { error() {} },
  });
  return { store, sent, alerts, clock };
}

const patientMessage = (extra = {}) => ({
  conversationId: "c1",
  visitorId: "v1",
  name: "Emma",
  everLive: true,
  assigneeId: null,
  message: { id: "m1", sender: "patient", text: "my private health question", at: new Date() },
  ...extra,
});

describe("live chat phone alerts: which events become alerts", () => {
  test("a patient-started chat, a queue entry and a patient message become alerts", () => {
    assert.equal(alertFor("chat:new", { conversationId: "c1", mode: "ai", name: "Emma" }).body, "Emma started a chat");
    assert.equal(alertFor("queue:new", { conversationId: "c1", name: "Emma" }).body, "Emma asked for a live agent");
    assert.equal(alertFor("chat:message", patientMessage()).body, "Emma sent a message");
  });

  test("an admin-started chat, AI/agent lines, notes and other events do not", () => {
    assert.equal(alertFor("chat:new", { conversationId: "c1", mode: "live", name: "Emma" }), null);
    for (const sender of ["ai", "agent", "note", "system"]) {
      assert.equal(alertFor("chat:message", patientMessage({ message: { id: "m", sender, text: "x" } })), null, sender);
    }
    assert.equal(alertFor("chat:message", patientMessage({ message: { id: "m", sender: "patient", text: "x", internal: true } })), null);
    for (const event of ["chat:updated", "chat:typing", "chat:taken"]) {
      assert.equal(alertFor(event, { conversationId: "c1" }), null, event);
    }
  });

  test("an alert never carries the message text", () => {
    const alert = alertFor("chat:message", patientMessage());
    assert.ok(!JSON.stringify(alert).includes("private health"));
  });

  test("no name reads as A patient", () => {
    assert.equal(alertFor("queue:new", { conversationId: "c1" }).body, "A patient asked for a live agent");
  });

  test("preferences keep only known boolean keys", () => {
    assert.deepEqual(cleanPrefs({ queue: false, aiMessages: true, evil: true, newChat: "no" }), {
      newChat: true,
      queue: false,
      messages: true,
      aiMessages: true,
    });
  });
});

describe("live chat phone alerts: who is alerted", () => {
  test("a queue entry goes to every agent phone, without message text", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }, { userId: "u2", token: TOKEN_B }] });
    const result = await alerts.handle("queue:new", { conversationId: "c1", name: "Emma" });
    assert.equal(result.sent, 2);
    assert.deepEqual(sent[0].tokens.sort(), [TOKEN_A, TOKEN_B].sort());
    assert.equal(sent[0].title, "Waiting for an agent");
    assert.deepEqual(sent[0].data, { kind: "queue", conversationId: "c1", everLive: "true", voice: "queue", notify: "1" });
  });

  test("a message in a held chat goes only to the agent holding it", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }, { userId: "u2", token: TOKEN_B }] });
    await alerts.handle("chat:message", patientMessage({ assigneeId: "u2" }));
    assert.deepEqual(sent[0].tokens, [TOKEN_B]);
  });

  test("a message in an AI chat goes only to phones that turned AI messages on", async () => {
    const { alerts, sent } = setup({
      rows: [
        { userId: "u1", token: TOKEN_A },
        { userId: "u2", token: TOKEN_B, prefs: { aiMessages: true } },
      ],
    });
    await alerts.handle("chat:message", patientMessage({ everLive: false }));
    assert.deepEqual(sent[0].tokens, [TOKEN_B]);
  });

  test("an alert turned off on a phone is not shown there, but the voice still plays (always on, like the web)", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A, prefs: { newChat: false } }] });
    const result = await alerts.handle("chat:new", { conversationId: "c1", mode: "ai", name: "Emma" });
    assert.equal(result.sent, 1);
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0].data, { kind: "newChat", conversationId: "", everLive: "false", voice: "ai", notify: "0" });
    assert.equal(sent[0].title, "");
    assert.equal(sent[0].body, "");
  });

  test("a message alert that is turned off is not sent at all", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A, prefs: { messages: false } }] });
    const result = await alerts.handle("chat:message", patientMessage());
    assert.equal(result.sent, 0);
    assert.equal(sent.length, 0);
  });

  test("users who are no longer agents (demoted or disabled) are skipped", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }, { userId: "gone", token: TOKEN_C }], allowed: ["u1"] });
    await alerts.handle("queue:new", { conversationId: "c1" });
    assert.deepEqual(sent[0].tokens, [TOKEN_A]);
  });

  test("message alerts for one chat are spaced out per phone", async () => {
    const clock = { t: 5_000_000 };
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }], clock });
    await alerts.handle("chat:message", patientMessage({ assigneeId: "u1" }));
    await alerts.handle("chat:message", patientMessage({ assigneeId: "u1", message: { id: "m2", sender: "patient", text: "x" } }));
    assert.equal(sent.length, 1);
    clock.t += MESSAGE_GAP_MS + 1;
    await alerts.handle("chat:message", patientMessage({ assigneeId: "u1", message: { id: "m3", sender: "patient", text: "x" } }));
    assert.equal(sent.length, 2);
  });

  test("tokens Firebase calls invalid are removed", async () => {
    const { alerts, store } = setup({ rows: [{ userId: "u1", token: TOKEN_A }, { userId: "u2", token: TOKEN_B }], invalid: [TOKEN_B] });
    const result = await alerts.handle("queue:new", { conversationId: "c1" });
    assert.equal(result.sent, 1);
    assert.deepEqual(store.devices.map((d) => d.token), [TOKEN_A]);
  });

  test("without Firebase config nothing is sent and nothing breaks", async () => {
    const { alerts } = setup({ rows: [{ userId: "u1", token: TOKEN_A }], firebase: false });
    const result = await alerts.handle("queue:new", { conversationId: "c1" });
    assert.deepEqual(result, { sent: 0, disabled: true });
  });

  test("a failing store never throws into the caller", async () => {
    const alerts = createPushAlerts({
      store: { find: async () => { throw new Error("db down"); } },
      send: async () => [],
      allowedUsers: async () => new Set(),
      log: { error() {} },
    });
    const result = await alerts.handle("queue:new", { conversationId: "c1" });
    assert.equal(result.failed, true);
  });
});

describe("live chat phone alerts: voice (like the web's spoken alerts)", () => {
  test("a phone whose agent signed out hears the voice but gets no names and no chat alerts", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }, { userId: "u2", token: TOKEN_B, voiceOnly: true }] });
    await alerts.handle("queue:new", { conversationId: "c1", name: "Emma" });
    assert.equal(sent.length, 2);
    assert.deepEqual(sent[0].tokens, [TOKEN_A]);
    assert.equal(sent[0].data.notify, "1");
    assert.deepEqual(sent[1].tokens, [TOKEN_B]);
    assert.deepEqual(sent[1].data, { kind: "queue", conversationId: "", everLive: "false", voice: "queue", notify: "0" });
    assert.ok(!JSON.stringify(sent[1]).includes("Emma"));
    sent.length = 0;
    await alerts.handle("chat:message", patientMessage());
    assert.deepEqual(sent[0].tokens, [TOKEN_A]);
  });

  test("the chat form is announced by voice only", async () => {
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }] });
    await alerts.handle("contact:submitted", { visitorId: "v9" });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].data.voice, "form");
    assert.equal(sent[0].data.notify, "0");
  });

  test("a new visitor: not in the first minute, not twice in 30 minutes, at most one every 10 seconds", async () => {
    const clock = { t: 10_000_000 };
    const { alerts, sent } = setup({ rows: [{ userId: "u1", token: TOKEN_A }], clock });
    await alerts.handleVisitor("upsert", { visitorId: "early" });
    assert.equal(sent.length, 0); // reconnecting visitors right after a restart are not new
    clock.t += VISITOR_WARMUP_MS;
    await alerts.handleVisitor("upsert", { visitorId: "early" });
    assert.equal(sent.length, 0); // already seen
    await alerts.handleVisitor("upsert", { visitorId: "v1" });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].data.voice, "visitor");
    assert.equal(sent[0].data.notify, "0");
    await alerts.handleVisitor("upsert", { visitorId: "v1" }); // a page change
    await alerts.handleVisitor("upsert", { visitorId: "v2" }); // within 10 seconds
    assert.equal(sent.length, 1);
    clock.t += VISITOR_VOICE_GAP_MS;
    await alerts.handleVisitor("upsert", { visitorId: "v3" });
    assert.equal(sent.length, 2);
    await alerts.handleVisitor("remove", { visitorId: "v4" });
    assert.equal(sent.length, 2);
  });
});

describe("live chat phone alerts: /devices routes", () => {
  async function server(alerts) {
    const app = express();
    const fakeAuth = (req, res, next) => {
      const role = req.headers["x-test-role"];
      if (!role) return res.status(401).json({ msg: "No token provided." });
      req.user = { id: req.headers["x-test-user"] || "u1", role };
      return next();
    };
    app.use("/api/admin/livechat", routes.create({ guard: [fakeAuth, liveChatAgentOnly], pushAlerts: alerts, files: { limits: { maxBytes: 1024 } } }));
    const srv = http.createServer(app);
    await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
    const url = `http://127.0.0.1:${srv.address().port}/api/admin/livechat/devices`;
    const call = (method, role, body, user) =>
      fetch(url, {
        method,
        headers: { "content-type": "application/json", ...(role ? { "x-test-role": role } : {}), ...(user ? { "x-test-user": user } : {}) },
        body: JSON.stringify(body),
      });
    return { call, close: () => new Promise((resolve) => srv.close(resolve)) };
  }

  test("an agent registers and removes their own phone", async () => {
    const { alerts, store } = setup();
    const s = await server(alerts);
    try {
      const res = await s.call("POST", "admin", { token: TOKEN_A, platform: "android", prefs: { aiMessages: true } });
      assert.equal(res.status, 200);
      assert.equal((await res.json()).prefs.aiMessages, true);
      assert.equal(store.devices[0].userId, "u1");
      // another agent cannot remove it
      const other = await s.call("DELETE", "admin", { token: TOKEN_A }, "u2");
      assert.equal((await other.json()).removed, false);
      assert.equal(store.devices.length, 1);
      const mine = await s.call("DELETE", "admin", { token: TOKEN_A });
      assert.equal((await mine.json()).removed, true);
      assert.equal(store.devices.length, 0);
    } finally {
      await s.close();
    }
  });

  test("the token moves to whoever signed in on the phone last", async () => {
    const { alerts, store } = setup();
    const s = await server(alerts);
    try {
      await s.call("POST", "admin", { token: TOKEN_A }, "u1");
      await s.call("POST", "superadmin", { token: TOKEN_A }, "u2");
      assert.equal(store.devices.length, 1);
      assert.equal(store.devices[0].userId, "u2");
    } finally {
      await s.close();
    }
  });

  test("a bad token is refused", async () => {
    const { alerts } = setup();
    const s = await server(alerts);
    try {
      const res = await s.call("POST", "admin", { token: "short" });
      assert.equal(res.status, 400);
      assert.equal((await res.json()).error, "invalid_token");
    } finally {
      await s.close();
    }
  });

  test("non-agents and anonymous callers are refused", async () => {
    const { alerts, store } = setup();
    const s = await server(alerts);
    try {
      for (const role of ["employeeadmin", "paymentadmin", "doctor", "user", "partner"]) {
        assert.equal((await s.call("POST", role, { token: TOKEN_A })).status, 403, role);
      }
      assert.equal((await s.call("POST", null, { token: TOKEN_A })).status, 401);
      assert.equal(store.devices.length, 0);
    } finally {
      await s.close();
    }
  });
});
