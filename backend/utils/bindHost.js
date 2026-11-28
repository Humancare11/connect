// The address the HTTP server listens on. Loopback by default: nginx on the same
// machine is the only thing that should reach Node. BIND_HOST=0.0.0.0 restores
// listening on every interface (a load balancer or another machine, or testing
// from a phone against a developer PC).
const DEFAULT_BIND_HOST = "127.0.0.1";

const resolveBindHost = (env = process.env) => String(env.BIND_HOST || "").trim() || DEFAULT_BIND_HOST;

module.exports = { DEFAULT_BIND_HOST, resolveBindHost };
