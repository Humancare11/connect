// A small outbound HTTPS POST for calls to a partner's server (policy check, webhooks). It exists to make those calls
// safe: https only, the resolved address must be public (so a partner URL cannot reach our own network), no redirects,
// a hard timeout and a response size cap.
const https = require("https");
const dns = require("dns");
const net = require("net");

const blocked = new net.BlockList();
for (const [addr, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blocked.addSubnet(addr, bits, "ipv4");
for (const [addr, bits] of [
  ["::", 96], // unspecified, loopback and the deprecated IPv4-compatible range (::a.b.c.d)
  ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
  ["64:ff9b::", 96], // NAT64 (RFC 6052): the last 32 bits are an IPv4 address, so it can reach private IPv4 hosts
  ["64:ff9b:1::", 48], // local-use NAT64 (RFC 8215)
]) blocked.addSubnet(addr, bits, "ipv6");

// The eight 16-bit groups of an IPv6 address (handles "::" and a trailing dotted IPv4), or null when it is not one.
function ipv6Groups(address) {
  if (net.isIP(address) !== 6) return null;
  let text = address.split("%")[0].toLowerCase();
  const dotted = /(\d+\.\d+\.\d+\.\d+)$/.exec(text);
  if (dotted) {
    const [a, b, c, d] = dotted[1].split(".").map(Number);
    text = text.slice(0, -dotted[1].length) + ((a << 8) | b).toString(16) + ":" + ((c << 8) | d).toString(16);
  }
  const [head, tail] = text.split("::");
  const left = head ? head.split(":") : [];
  const right = tail === undefined ? [] : tail ? tail.split(":") : [];
  const fill = tail === undefined ? [] : new Array(8 - left.length - right.length).fill("0");
  const groups = [...left, ...fill, ...right].map((g) => parseInt(g, 16));
  return groups.length === 8 && groups.every((g) => Number.isInteger(g)) ? groups : null;
}

// An IPv4 address hidden inside an IPv6 one (IPv4-mapped ::ffff:a.b.c.d in either spelling, or NAT64), as dotted text.
function embeddedIPv4(groups) {
  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;
  const mapped = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff;
  const nat64 = g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0;
  if (!mapped && !nat64) return null;
  return `${g6 >> 8}.${g6 & 255}.${g7 >> 8}.${g7 & 255}`;
}

// True when the address is something a partner URL may point to.
function isPublicAddress(address) {
  const family = net.isIP(address);
  if (!family) return false;
  if (family === 6) {
    const groups = ipv6Groups(address);
    if (!groups) return false;
    const inner = embeddedIPv4(groups);
    // An embedded IPv4 must itself be public. (NAT64 is also blocked outright below, as a whole range.)
    if (inner && !isPublicAddress(inner)) return false;
    return !blocked.check(address, "ipv6");
  }
  return !blocked.check(address, "ipv4");
}

// dns.lookup replacement that refuses a non-public result. Checking at connect time (not before) also stops DNS rebinding.
function guardedLookup(hostname, options, callback) {
  dns.lookup(hostname, options, (err, address, family) => {
    if (err) return callback(err);
    const list = Array.isArray(address) ? address : [{ address, family }];
    if (!list.length || list.some((a) => !isPublicAddress(a.address))) {
      return callback(new Error("destination_not_public"));
    }
    return callback(null, address, family);
  });
}

// POST a JSON body. Resolves { status, body } (body = text, at most maxBytes) or rejects with Error(code) where code is one of
// invalid_url, timeout, destination_not_public, response_too_large, network_error. Never includes the body in an error.
function postJson(url, body, { headers = {}, timeoutMs = 3000, maxBytes = 64 * 1024, lookup = guardedLookup } = {}) {
  return new Promise((resolve, reject) => {
    let target;
    try {
      target = new URL(url);
    } catch {
      return reject(new Error("invalid_url"));
    }
    if (target.protocol !== "https:" || target.username || target.password) return reject(new Error("invalid_url"));
    // Node does not call `lookup` for an IP address written in the URL (https://127.0.0.1/, https://[::1]/), so a
    // literal address is checked here; host names are checked by the lookup at connect time.
    const literal = target.hostname.replace(/^\[|\]$/g, "");
    if (net.isIP(literal) && !isPublicAddress(literal)) return reject(new Error("destination_not_public"));

    const payload = Buffer.from(typeof body === "string" ? body : JSON.stringify(body), "utf8");
    let settled = false;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(value);
    };

    const req = https.request(
      {
        protocol: "https:",
        hostname: target.hostname,
        port: target.port || 443,
        path: `${target.pathname}${target.search}`,
        method: "POST",
        lookup,
        headers: { "Content-Type": "application/json", "Content-Length": payload.length, Accept: "application/json", ...headers },
      },
      (res) => {
        const chunks = [];
        let size = 0;
        res.on("data", (chunk) => {
          size += chunk.length;
          if (size > maxBytes) {
            req.destroy();
            return done(reject, new Error("response_too_large"));
          }
          chunks.push(chunk);
        });
        res.on("end", () => done(resolve, { status: res.statusCode, body: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", () => done(reject, new Error("network_error")));
      }
    );
    const timer = setTimeout(() => {
      req.destroy();
      done(reject, new Error("timeout"));
    }, timeoutMs);
    req.on("error", (err) => done(reject, new Error(err.message === "destination_not_public" ? "destination_not_public" : "network_error")));
    req.end(payload);
  });
}

module.exports = { postJson, isPublicAddress };
