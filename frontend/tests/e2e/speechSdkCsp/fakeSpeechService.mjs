// A stand-in for Azure's speech websocket, just enough for the real Speech SDK to connect and stream audio to it.
// It answers nothing back (no recognition results); it only counts the audio the SDK sends, so a test can tell
// whether the SDK keeps sending audio after its first 5 seconds (the part it sends at once, before its own timer
// starts pacing the rest).
//
// The SDK's binary frame: 2-byte big-endian header length, the text headers ("Path: audio", ...), then the audio bytes.
import http from "node:http";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { WebSocketServer } = require("ws");

export async function startFakeSpeechService({ port = 0 } = {}) {
  const stats = { connections: 0, textMessages: [], audioMessages: 0, audioBytes: 0, firstAudioAt: 0, lastAudioAt: 0 };
  const server = http.createServer((req, res) => { res.statusCode = 404; res.end(); });
  const wss = new WebSocketServer({ server });
  wss.on("connection", (socket) => {
    stats.connections += 1;
    socket.on("message", (data, isBinary) => {
      if (!isBinary) {
        const path = /Path:\s*([^\r\n]+)/i.exec(String(data))?.[1] || "";
        stats.textMessages.push(path.trim());
        return;
      }
      const buf = Buffer.from(data);
      if (buf.length < 2) return;
      const headerLength = buf.readUInt16BE(0);
      const headers = buf.subarray(2, 2 + headerLength).toString("utf8");
      if (!/Path:\s*audio/i.test(headers)) return;
      const audio = buf.length - 2 - headerLength;
      stats.audioMessages += 1;
      stats.audioBytes += audio;
      const now = Date.now();
      if (!stats.firstAudioAt) stats.firstAudioAt = now;
      stats.lastAudioAt = now;
    });
  });
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  return {
    port: server.address().port,
    stats,
    close: () => new Promise((resolve) => { for (const c of wss.clients) c.terminate(); wss.close(); server.close(() => resolve()); }),
  };
}
