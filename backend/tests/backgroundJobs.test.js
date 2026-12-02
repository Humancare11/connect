const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { backgroundJobsEnabled, disabledMessage, JOBS } = require("../utils/backgroundJobs");

test("on by default (today's behaviour), and for anything that is not an explicit 'off'", () => {
  for (const value of [undefined, "", "   ", "true", "TRUE", "1", "yes", "enabled", "maybe", "falsey", "none"]) {
    assert.equal(backgroundJobsEnabled({ BACKGROUND_JOBS_ENABLED: value }), true, String(value));
  }
  assert.equal(backgroundJobsEnabled({}), true);
});

test("off for false, 0, off and no, in any letter case and with spaces", () => {
  for (const value of ["false", "FALSE", " False ", "0", "off", "OFF", "no", "No"]) {
    assert.equal(backgroundJobsEnabled({ BACKGROUND_JOBS_ENABLED: value }), false, String(value));
  }
});

test("the log line names the setting and all six jobs", () => {
  const message = disabledMessage();
  assert.match(message, /BACKGROUND_JOBS_ENABLED=false/);
  for (const job of ["retention cleanup", "search analytics rollup", "invoice reconciliation", "pending reports", "email sync", "marketing worker"]) assert.ok(message.includes(job), job);
  assert.equal(JOBS.length, 6);
});

test("server.js starts exactly those six timers, and only inside the switch; the retention defaults seed stays outside it", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8").replace(/\r\n/g, "\n");
  const start = source.indexOf("if (backgroundJobsEnabled()) {");
  assert.ok(start > 0, "the switch is there");
  const end = source.indexOf("} else {", start);
  const block = source.slice(start, end);
  for (const call of ["scheduleRetentionCleanup()", "scheduleSearchAnalyticsRollup()", "scheduleInvoiceReconciliation()", "schedulePendingReports()", "scheduleEmailSync()", "startMarketingWorker()"]) {
    assert.ok(block.includes(call), `${call} is inside the switch`);
    assert.equal(source.split(call).length - 1, 1, `${call} is called once, nowhere outside the switch`);
  }
  assert.ok(source.slice(end, end + 200).includes("disabledMessage()"), "the else branch logs the one line");
  assert.ok(source.indexOf("await ensureRetentionDefaults();") < start, "ensureRetentionDefaults (a seed, not a timer) is not switched off");
});
