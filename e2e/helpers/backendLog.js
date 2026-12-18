// What the local backend printed, live: the reporter (reporters/failure-logs-
// reporter.js) appends every line of the backend's output to one file per run,
// so a test can count lines that appeared while it ran.
import fs from "node:fs";
import path from "node:path";

export const liveBackendLogPath = () =>
  path.resolve("test-results", "backend-live", `${process.env.E2E_RUN_ID || "run"}.log`);

const read = () => {
  try {
    return fs.readFileSync(liveBackendLogPath(), "utf8");
  } catch {
    return "";
  }
};

// A marker for "from now on"; lines are flushed asynchronously, so readers settle first.
export const backendLogMark = () => read().length;

export async function backendLogSince(mark, { settleMs = 1500 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, settleMs));
  return read().slice(mark).split(/\r?\n/).filter(Boolean);
}

export const notInRoomLines = (lines) => lines.filter((l) => /not_in_room/.test(l));
