// Test-only: preloaded into the e2e backend (NODE_OPTIONS=--require ...) by the golden recording run
// (tests/appointment-golden-recording.spec.js). It writes every Socket.IO event the server receives or sends,
// one JSON line each, to the file named by E2E_SOCKET_LOG. Nothing changes in how the server behaves: the hooks
// only observe, and without E2E_SOCKET_LOG (or outside server.js) this file does nothing at all.
//
// Observed on the server, so the recording is the same whether a browser used polling or WebSocket.
// Secrets are never written: token / sessionToken / pin / password / refreshToken values become "<redacted>".
const fs = require("node:fs");
const path = require("node:path");

const out = process.env.E2E_SOCKET_LOG;
if (out && /server\.js$/.test(process.argv[1] || "")) {
  const backend = path.resolve(__dirname, "..", "..", "backend");
  const sioDir = path.dirname(require.resolve("socket.io/package.json", { paths: [backend] }));
  const { Socket } = require(path.join(sioDir, "dist", "socket.js"));

  const SECRET_KEYS = new Set(["token", "sessionToken", "pin", "password", "refreshToken", "accessToken", "auth"]);
  const started = Date.now();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, "");

  const clean = (value, depth = 0) => {
    if (typeof value === "function") return "<fn>";
    if (value === null || typeof value !== "object") return value;
    if (depth > 6) return "<deep>";
    if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
    const copy = {};
    for (const [k, v] of Object.entries(value)) copy[k] = SECRET_KEYS.has(k) ? "<redacted>" : clean(v, depth + 1);
    return copy;
  };

  const write = (socket, dir, event, args, extra = {}) => {
    try {
      const line = {
        t: Date.now() - started,
        at: Date.now(),
        sid: socket.id,
        dir,
        event: String(event),
        args: clean(args),
        ...extra,
      };
      fs.appendFileSync(out, JSON.stringify(line) + "\n");
    } catch {
      // Recording must never disturb the server.
    }
  };

  // Incoming events (before any handler runs). packet.id set = the client passed an ack callback.
  const onevent = Socket.prototype.onevent;
  Socket.prototype.onevent = function recordIncoming(packet) {
    const [event, ...args] = packet.data || [];
    write(this, "in", event, args, packet.id != null ? { ack: true } : {});
    return onevent.call(this, packet);
  };

  // Outgoing events: called once per recipient socket, for socket.emit() and for room broadcasts alike.
  const notify = Socket.prototype.notifyOutgoingListeners;
  Socket.prototype.notifyOutgoingListeners = function recordOutgoing(packet) {
    if (packet && (packet.type === 2 || packet.type === 5)) {
      const [event, ...args] = packet.data || [];
      write(this, "out", event, args);
    }
    return notify.call(this, packet);
  };

  // Ack replies (join-appointment-room answers its callback).
  const ack = Socket.prototype.ack;
  Socket.prototype.ack = function recordAck(id) {
    const reply = ack.call(this, id);
    const socket = this;
    return function recordedAck(...args) {
      write(socket, "out", "<ack>", args);
      return reply.apply(this, args);
    };
  };

  const onclose = Socket.prototype._onclose;
  Socket.prototype._onclose = function recordClose(reason, ...rest) {
    if (this.connected) write(this, "in", "<disconnect>", [reason]);
    return onclose.call(this, reason, ...rest);
  };

  const onconnect = Socket.prototype._onconnect;
  Socket.prototype._onconnect = function recordConnect(...args) {
    write(this, "in", "<connect>", [], { recovered: Boolean(this.recovered) });
    return onconnect.apply(this, args);
  };
}
