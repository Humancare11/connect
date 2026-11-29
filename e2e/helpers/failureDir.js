// Where the logs of a failed test go:
//   test-results/failures/<run>/<spec>--<title>/
// Shared by the browser-log fixture (harness.js, runs in the worker) and the
// backend-log reporter (runs in the main process), so both land together.
// E2E_RUN_ID is set once by playwright.config.js, so runs never overwrite
// each other. Playwright does not clean this folder.
import path from "node:path";

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function failureDir(specFile, title, retry = 0) {
  const spec = path.basename(specFile).replace(/\.spec\.js$/, "");
  const name = `${spec}--${slug(title).slice(0, 60)}${retry ? `-retry${retry}` : ""}`;
  return path.resolve("test-results", "failures", process.env.E2E_RUN_ID || "run", name);
}
