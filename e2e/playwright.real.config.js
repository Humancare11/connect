// Real-browser direct-call test against an existing environment (UAT).
// No local servers, no seeding: set DVC_URL_IN, DVC_URL_CO, DVC_DOCTOR_PIN and
// DVC_PATIENT_PIN (see REAL-BROWSER-RUN.md), then
//   npx playwright test -c playwright.real.config.js
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "real-direct-call.spec.js",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 10 * 60_000,
  reporter: [["list"]],
  // Own browsers are launched by the helper (separate processes, headed).
  use: { headless: false },
});
