// The stand-in server for the two-browser soak: a socket.io call relay that behaves like the real one for translation (rooms, the sender's
// role stamped on every message, "not_in_room" refused until the re-join) and a small HTTP API (speech token, saved transcript lines, the
// missed-lines backfill, the notice). Everything is kept in memory for one run. No database, no real users, no PHI.
//
// --azure: the token comes from Azure (issueToken) with the key in THIS terminal's environment (AZURE_SPEECH_KEY / AZURE_SPEECH_REGION);
// the key is never logged, written or sent anywhere else.
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const RELAYED = ["caption", "caption-ack", "lang-changed", "tr-status", "lang-request"];

function loadSocketIo() {
  // the backend's socket.io (the frontend only has the client)
  const req = createRequire(path.resolve(here, "..", "..", "..", "backend", "package.json"));
  return req("socket.io");
}

export async function startSoakServer({ azure = false, appointmentId, log = () => {} } = {}) {
  const store = []; // { role, clientId, original, translations, sourceLang, spokeAt, flags }
  const stats = { tokens: { doctor: 0, patient: 0 }, refusedNotInRoom: 0, relayed: 0, joins: 0 };
  let shortTokenNext = { doctor: false, patient: false };

  async function issueToken() {
    if (!azure) return { token: "soak-mock-token", region: "eastus", expiresInSeconds: 600 };
    const key = process.env.AZURE_SPEECH_KEY, region = process.env.AZURE_SPEECH_REGION || "eastus";
    if (!key) throw new Error("AZURE_SPEECH_KEY is not set in this terminal");
    const res = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": key, "Content-Length": "0" } });
    if (!res.ok) throw new Error(`issueToken answered ${res.status}`);
    return { token: await res.text(), region, expiresInSeconds: 600 };
  }

  const json = (res, status, body) => { res.statusCode = status; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(body)); };
  const readBody = (req) => new Promise((resolve) => { let b = ""; req.on("data", (d) => { b += d; }); req.on("end", () => { try { resolve(JSON.parse(b || "{}")); } catch { resolve({}); } }); });

  // connect-style middleware for the Vite dev server: /soak-api/...
  async function api(req, res, next) {
    const url = new URL(req.url, "http://x");
    if (!url.pathname.startsWith("/soak-api/")) return next();
    const role = url.searchParams.get("role") === "doctor" ? "doctor" : "patient";
    try {
      if (url.pathname === "/soak-api/speech-token") {
        stats.tokens[role] += 1;
        const t = await issueToken();
        if (shortTokenNext[role]) { shortTokenNext[role] = false; t.expiresInSeconds = 150; } // the "token runs out" trouble (--azure)
        return json(res, 200, t);
      }
      const m = /^\/soak-api\/appointments\/([0-9a-f]{24})\/(transcript|transcript-notice|transcript\/missed)$/.exec(url.pathname);
      if (!m) return json(res, 404, { error: "not found" });
      if (m[2] === "transcript-notice") return json(res, 200, { recorded: true });
      if (m[2] === "transcript" && req.method === "POST") {
        const body = await readBody(req);
        let accepted = 0, duplicates = 0;
        for (const it of Array.isArray(body.items) ? body.items : []) {
          if (it.type !== "line") { accepted += 1; continue; }
          if (store.some((l) => l.role === role && l.clientId === it.clientId)) { duplicates += 1; continue; }
          store.push({ role, clientId: String(it.clientId), original: String(it.original || ""), translations: it.translations || {}, sourceLang: it.sourceLang || "", spokeAt: Date.now() - (Number(it.ageMs) || 0), flags: it.flags || {} });
          accepted += 1;
        }
        return json(res, 200, { accepted, duplicates, rejected: [] });
      }
      if (m[2] === "transcript/missed") {
        const since = Number(url.searchParams.get("since"));
        const other = role === "doctor" ? "patient" : "doctor";
        const lines = store.filter((l) => l.role === other && l.spokeAt >= since && l.spokeAt >= Date.now() - 600000 && !(l.flags && l.flags.suspectedEcho)).slice(0, 50)
          .map((l) => ({ clientId: l.clientId, spokeAt: new Date(l.spokeAt).toISOString(), sourceLang: l.sourceLang, original: l.original, translations: l.translations, confidenceTier: "high", check: Boolean(l.flags && (l.flags.doseCheck || l.flags.hinglish)) }));
        return json(res, 200, { lines });
      }
      return json(res, 404, { error: "not found" });
    } catch (e) { log(`soak api error: ${String(e.message).slice(0, 120)}`); return json(res, 503, { error: "soak server error" }); }
  }

  // the call relay
  const { Server } = loadSocketIo();
  const httpServer = http.createServer();
  const io = new Server(httpServer, { cors: { origin: true } });
  const room = `appointment_${appointmentId}`;
  io.on("connection", (socket) => {
    const role = socket.handshake.query.role === "doctor" ? "doctor" : "patient";
    socket.on("soak-join", () => {
      socket.join(room); stats.joins += 1;
      socket.emit("soak-room-joined", { role });
      socket.to(room).emit("peer-joined", { role });
    });
    for (const event of RELAYED) {
      socket.on(event, (payload) => {
        if (!socket.rooms.has(room)) { stats.refusedNotInRoom += 1; socket.emit("signaling-error", { reason: "not_in_room", event }); return; }
        stats.relayed += 1;
        socket.to(room).emit(event, { ...(payload && typeof payload === "object" ? payload : {}), from: role });
      });
    }
  });
  await new Promise((r) => httpServer.listen(0, "127.0.0.1", r));
  const socketUrl = `http://127.0.0.1:${httpServer.address().port}`;
  return {
    api, socketUrl, store, stats,
    shortTokenNext: (role) => { shortTokenNext[role] = true; },
    async close() { io.close(); await new Promise((r) => httpServer.close(() => r())); },
  };
}
