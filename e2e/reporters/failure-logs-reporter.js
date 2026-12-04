// When a test fails, saves what the local servers printed while it ran
// (backend.log) and the error (error.txt). The browser console logs are saved
// next to them by the fixture in helpers/harness.js.
import fs from "node:fs";
import path from "node:path";
import { failureDir } from "../helpers/failureDir.js";
import { liveBackendLogPath } from "../helpers/backendLog.js";

const MAX_LINES = 200_000;
const LEAD_MS = 5_000; // also keep what was printed just before the test

export default class FailureLogsReporter {
  lines = []; // { at, text } from the web servers
  started = new Map();

  // Web-server output arrives without a test; test output is not collected.
  onStdOut(chunk, test) {
    if (!test) this.collect(chunk);
  }

  onStdErr(chunk, test) {
    if (!test) this.collect(chunk);
  }

  collect(chunk) {
    const at = Date.now();
    const plain = chunk.toString().replace(/\u001b\[[0-9;]*m/g, ""); // no colours
    const kept = [];
    for (const text of plain.split(/\r?\n/)) {
      if (text) {
        this.lines.push({ at, text });
        kept.push(text);
      }
    }
    // The whole backend log, live, so a test can assert on what the backend
    // printed while it ran (helpers/backendLog.js).
    if (kept.length) {
      try {
        const file = liveBackendLogPath();
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.appendFileSync(file, `${kept.join("\n")}\n`);
      } catch {
        // Never let logging break the run.
      }
    }
    if (this.lines.length > MAX_LINES) this.lines.splice(0, this.lines.length - MAX_LINES);
  }

  onTestBegin(test) {
    this.started.set(test.id, Date.now());
  }

  onTestEnd(test, result) {
    if (result.status === "skipped" || result.status === test.expectedStatus) return;
    const from = (this.started.get(test.id) || 0) - LEAD_MS;
    const dir = failureDir(test.location.file, test.title, result.retry);
    fs.mkdirSync(dir, { recursive: true });
    const server = this.lines
      .filter((l) => l.at >= from)
      .map((l) => `${new Date(l.at).toISOString()} ${l.text}`);
    fs.writeFileSync(path.join(dir, "backend.log"), `${server.join("\n")}\n`);
    const errors = (result.errors || []).map((e) => e.stack || e.message || "").join("\n\n");
    fs.writeFileSync(
      path.join(dir, "error.txt"),
      `${test.title}\n${result.status} after ${(result.duration / 1000).toFixed(1)}s\n\n` +
        errors.replace(/\u001b\[[0-9;]*m/g, ""),
    );
    // eslint-disable-next-line no-console
    console.log(`  logs of this failure: ${dir}`);
  }

  printsToStdio() {
    return false;
  }
}
