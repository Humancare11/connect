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
for (const [addr, bits] of [["::", 128], ["::1", 128], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8]]) {
  blocked.addSubnet(addr, bits, "ipv6");
}

// True when the address is something a partner URL may point to.
function isPublicAddress(address) {
  const family = net.isIP(address);
  if (!family) return false;
  if (family === 6) {
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
    if (mapped) return isPublicAddress(mapped[1]);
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
