// Pre-call check: can this browser reach the call relay (TURN) over UDP, TCP and
// TLS, and are camera / microphone available? Informational only - nothing here
// ever blocks or delays joining. Only pass / fail is reported.

// A relay allocation over TCP or TLS to a distant region, after a slow DNS
// answer, can take several seconds. Nothing waits for this result.
export const RELAY_TIMEOUT_MS = 10000;
export const TRANSPORTS = ["udp", "tcp", "tls"];

const transportOf = (url) => {
  if (/^turns:/i.test(url)) return "tls";
  if (!/^turn:/i.test(url)) return "";
  return /[?&]transport=tcp/i.test(url) ? "tcp" : "udp";
};

// The configured TURN servers, keeping only the URLs of one transport.
export const relayServersFor = (iceServers, transport) =>
  (Array.isArray(iceServers) ? iceServers : []).flatMap((server) => {
    const urls = [].concat(server?.urls || []).filter((url) => transportOf(String(url)) === transport);
    return urls.length && server.username && server.credential
      ? [{ urls, username: server.username, credential: server.credential }]
      : [];
  });

// Resolves true as soon as a relay candidate is gathered through these servers.
export function gathersRelayCandidate(
  iceServers,
  { PeerConnection = globalThis.RTCPeerConnection, timeoutMs = RELAY_TIMEOUT_MS } = {},
) {
  return new Promise((resolve) => {
    let pc = null;
    let timer = null;
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        pc?.close(); // releases the relay allocation
      } catch {
        /* already closed */
      }
      resolve(result);
    };
    try {
      pc = new PeerConnection({ iceServers, iceTransportPolicy: "relay" });
      timer = setTimeout(() => finish(false), timeoutMs);
      // Why a relay failed, for whoever opens the console: 401 = the server
      // refused the credentials, 701 = it could not be reached at all.
      pc.onicecandidateerror = (event) => {
        console.warn("[precall] relay error", { url: event.url, code: event.errorCode, text: event.errorText });
      };
      pc.onicecandidate = (event) => {
        if (!event.candidate) finish(false);
        else if (/ typ relay/.test(event.candidate.candidate || "")) finish(true);
      };
      // Something to negotiate, without touching the camera or microphone.
      pc.createDataChannel("precall");
      Promise.resolve(pc.createOffer())
        .then((offer) => pc.setLocalDescription(offer))
        .catch(() => finish(false));
    } catch {
      finish(false);
    }
  });
}

// { udp, tcp, tls }: "pass" | "fail" | "not_tested" (no server for it).
export async function testRelays(iceServers, options) {
  const results = await Promise.all(
    TRANSPORTS.map(async (transport) => {
      const servers = relayServersFor(iceServers, transport);
      if (!servers.length) return [transport, "not_tested"];
      return [transport, (await gathersRelayCandidate(servers, options)) ? "pass" : "fail"];
    }),
  );
  return Object.fromEntries(results);
}

// What the stream really holds, read from its live tracks.
export function mediaFromStream(stream) {
  const tracks = stream?.getTracks?.() || [];
  const live = (kind) => tracks.some((t) => t.kind === kind && t.readyState !== "ended");
  return { camera: live("video"), microphone: live("audio") };
}

// What goes into the admin call report: pass / fail only, untested left out.
export function summarizePrecheck({ media, relay, inApp }) {
  const summary = {
    camera: media.camera ? "pass" : "fail",
    microphone: media.microphone ? "pass" : "fail",
    browser: inApp ? "fail" : "pass",
  };
  for (const transport of TRANSPORTS) {
    if (relay[transport] === "pass" || relay[transport] === "fail") summary[transport] = relay[transport];
  }
  return summary;
}

// The sentence shown for the connection result.
export function relayMessage(relay) {
  if (!relay) return { status: "checking", text: "Checking the connection..." };
  const tested = TRANSPORTS.filter((t) => relay[t] !== "not_tested");
  const failed = tested.filter((t) => relay[t] === "fail");
  if (!tested.length) return { status: "warn", text: "The call relay could not be tested." };
  if (!failed.length) return { status: "ok", text: "Call relay reachable." };
  if (failed.length === tested.length) {
    return { status: "warn", text: "Could not reach the call relay. If the call does not connect, try another network." };
  }
  return {
    status: "warn",
    text: `Your network blocks ${failed.map((t) => t.toUpperCase()).join(" and ")}. The call should still work.`,
  };
}
