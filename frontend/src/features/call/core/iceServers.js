// Moved unchanged from pages/VideoCall.jsx (Phase 2, move only). ICE server checks and the STUN-only fallback.
// ── ICE server config: fetched from the backend, not baked in at build time ──
// TURN credentials used to live in VITE_* env vars, which Vite inlines
// directly into the public JS bundle — anyone opening devtools on the site
// could read the permanent TURN username/password and use the relay
// indefinitely. The backend now mints a short-lived, per-request TURN
// credential (coturn's "TURN REST API" convention) behind an authenticated
// endpoint (see GET /api/rtc/ice-servers) instead, so nothing long-lived ever
// reaches the client. These helpers just validate what came back.
export const isTurnUrl = (url) => /^turns?:/i.test(String(url || ""));

export const normalizeIceUrls = (urls) =>
  Array.isArray(urls) ? urls : [urls].filter(Boolean);

export const sanitizeIceServers = (iceServers) =>
  Array.isArray(iceServers)
    ? iceServers.filter(
      (server) =>
        server &&
        typeof server === "object" &&
        normalizeIceUrls(server.urls).length > 0,
    )
    : [];

export const validateIceServers = (iceServers) => {
  if (!iceServers.length) return "No ICE servers were returned by the server.";

  for (const server of iceServers) {
    const urls = normalizeIceUrls(server.urls);
    for (const url of urls) {
      if (isTurnUrl(url) && (!server.username || !server.credential)) {
        return "A TURN server is missing its credential.";
      }
    }
  }

  return "";
};

export const getIceCandidateType = (candidate = "") => {
  if (candidate.includes(" typ host")) return "host (local)";
  if (candidate.includes(" typ srflx")) return "srflx (STUN)";
  if (candidate.includes(" typ relay")) return "relay (TURN)";
  if (candidate.includes(" typ prflx")) return "prflx";
  return "unknown";
};

export const describeIceCandidate = (candidate = "") => {
  const value = String(candidate || "");
  const addressMatch = value.match(
    /(?:^| )(?:raddr )?([0-9]{1,3}(?:\.[0-9]{1,3}){3}|[a-z0-9-]+\.local)(?: |$)/i,
  );
  const protocolMatch = value.match(/ (udp|tcp) /i);
  return {
    type: getIceCandidateType(value),
    protocol: protocolMatch?.[1]?.toLowerCase() || "unknown",
    address: addressMatch?.[1] || "",
  };
};

// STUN-only config used when /api/rtc/ice-servers is unreachable or unusable:
// a call that may fail on strict NATs beats a dead "not configured" screen.
export const FALLBACK_ICE_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
  iceCandidatePoolSize: 10,
  bundlePolicy: "max-bundle",
  rtcpMuxPolicy: "require",
};
