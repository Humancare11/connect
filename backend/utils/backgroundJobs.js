// BACKGROUND_JOBS_ENABLED: one switch for the timers server.js starts at boot (retention cleanup, search analytics rollup, invoice
// reconciliation, pending reports, e-mail sync, the marketing worker).
//
//   unset, empty, "true" or anything else   on (today's behaviour)
//   "false", "0", "off" or "no"              off: none of those timers is started and one line says so
//
// Meant for a second server that shares a database with the main one (a test server), so two servers do not run the same cleanups and
// syncs on the same data. It switches nothing else off: the API, sockets and calls are unaffected.
const OFF_VALUES = new Set(["false", "0", "off", "no"]);

function backgroundJobsEnabled(env = process.env) {
  return !OFF_VALUES.has(String(env.BACKGROUND_JOBS_ENABLED ?? "").trim().toLowerCase());
}

const JOBS = ["retention cleanup", "search analytics rollup", "invoice reconciliation", "pending reports", "email sync", "marketing worker"];
const disabledMessage = () => `[jobs] BACKGROUND_JOBS_ENABLED=false: background jobs are disabled (${JOBS.join(", ")} are not started on this server).`;

module.exports = { backgroundJobsEnabled, disabledMessage, JOBS };
