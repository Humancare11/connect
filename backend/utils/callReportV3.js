// utils/callReportV3.js
//
// CALL_REPORT_V3 (server env flag, default off): clearer Call Report wording -
// who did it (Doctor / Patient), readable reasons for a dropped connection, when a
// call link was opened, and where each person connected from (country + network).
// Pure helpers; no I/O. The flag is read on every call so a restart is the only
// thing needed to turn it on.
const ON = /^(1|true|on|yes)$/i;

function callReportV3Enabled(env = process.env) {
  return ON.test(String(env.CALL_REPORT_V3 || "").trim());
}

// Why a socket closed, as Socket.IO names it -> what an admin should read.
const SOCKET_REASON_TEXT = {
  "transport close": "Connection closed by their browser or network (tab closed, laptop slept, network or VPN changed)",
  "ping timeout": "Their device stopped responding (phone locked, app in background, or network lost)",
  "transport error": "A network error broke the connection (weak signal, network or VPN changed)",
  "client namespace disconnect": "The app closed the connection (leaving or reconnecting)",
  "server namespace disconnect": "The server disconnected them",
  "server shutting down": "The server was restarting",
};

// A disconnect_reason (what the app recorded) wins over the raw socket reason; "unknown"
// carries no information, so the socket reason is used instead.
const APP_REASON_TEXT = {
  left_call: "Left the call",
  ping_timeout: SOCKET_REASON_TEXT["ping timeout"],
  tab_closed: "They closed the tab or app",
  network_lost: "Their network was lost",
};

function readableDisconnect({ disconnectReason, socketIoReason } = {}) {
  if (disconnectReason && APP_REASON_TEXT[disconnectReason]) return APP_REASON_TEXT[disconnectReason];
  if (socketIoReason && SOCKET_REASON_TEXT[socketIoReason]) return SOCKET_REASON_TEXT[socketIoReason];
  return "";
}

// Network names (autonomous system organisation, from the offline DB-IP ASN database) that
// belong to hosting / data-centre / VPN providers rather than to a home or mobile
// connection. A person on one of these is usually on a VPN, a proxy or a cloud machine.
const HOSTING_PATTERNS = [
  /\bamazon\b/i, /\baws\b/i, /\bgoogle\s+(llc|cloud)\b/i, /\bmicrosoft\b/i, /\bazure\b/i, /\boracle\b/i,
  /\bdigitalocean\b/i, /\blinode\b/i, /\bakamai\b/i, /\bvultr\b/i, /\bchoopa\b/i, /\bhetzner\b/i, /\bovh\b/i,
  /\bscaleway\b/i, /\bleaseweb\b/i, /\bcontabo\b/i, /\bhostinger\b/i, /\bm247\b/i, /\bdatacamp\b/i, /\bcdn77\b/i,
  /\bcloudflare\b/i, /\balibaba\b/i, /\btencent\b/i, /\bpacket\s*host\b/i, /\bquadranet\b/i, /\bcolo(crossing)?\b/i,
  /\bnord\s*vpn\b/i, /\bnordvpn\b/i, /\bexpressvpn\b/i, /\bsurfshark\b/i, /\bmullvad\b/i, /\bproton\b/i,
  /\bprivate\s+internet\s+access\b/i, /\bcyberghost\b/i, /\bvpn\b/i, /\bproxy\b/i, /\bhosting\b/i,
  /\bdata\s*cent(er|re)\b/i, /\bdatacent(er|re)\b/i,
];

function isHostingNetwork(organisation) {
  const text = String(organisation || "");
  return text.length > 0 && HOSTING_PATTERNS.some((re) => re.test(text));
}

const HINT_TEXT = {
  different_country: "Different country than usual - may be on a VPN/proxy",
  hosting: "Hosting/VPN network",
};

// iso codes compared in upper case; "" when either side is unknown (no hint is better than a wrong one).
function vpnHint({ ipCountryIso, usualCountryIso, network } = {}) {
  const ip = String(ipCountryIso || "").toUpperCase();
  const usual = String(usualCountryIso || "").toUpperCase();
  if (ip && usual && ip !== usual) return "different_country";
  if (isHostingNetwork(network)) return "hosting";
  return "";
}

module.exports = {
  callReportV3Enabled,
  readableDisconnect,
  isHostingNetwork,
  vpnHint,
  HINT_TEXT,
  SOCKET_REASON_TEXT,
};
