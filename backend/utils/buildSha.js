// The short commit the running server was started from, for log lines that must say which build they came from (the live translation
// health lines). BUILD_SHA wins when set (a deploy without git); otherwise asked from git once; "unknown" if neither works. Never throws.
const { execFileSync } = require("child_process");

let cached = null;
function getBuildSha(env = process.env) {
  if (cached !== null) return cached;
  const given = String(env.BUILD_SHA || "").trim().toLowerCase();
  if (/^[0-9a-f]{4,40}$/.test(given)) { cached = given.slice(0, 8); return cached; }
  try {
    const sha = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], { cwd: __dirname, stdio: ["ignore", "pipe", "ignore"], timeout: 3000 }).toString().trim().toLowerCase();
    cached = /^[0-9a-f]{4,40}$/.test(sha) ? sha : "unknown";
  } catch {
    cached = "unknown";
  }
  return cached;
}

module.exports = { getBuildSha, _reset() { cached = null; } };
