// Resolves which environment the e2e run targets and the test credentials.
//
// Two modes:
//  - LOCAL STACK (default): Playwright starts a throwaway mongod, the backend
//    and the Vite dev server (see playwright.config.js), a seed step creates a
//    doctor/patient/appointment/direct room in that throwaway DB, and — since
//    it's a disposable database — any TEST_* credential you didn't provide is
//    generated randomly for this run. Nothing is hardcoded.
//  - EXISTING ENVIRONMENT: set E2E_BASE_URL (e.g. a staging URL). No servers
//    are started and nothing is seeded; you must provide all TEST_* variables
//    and TEST_APPOINTMENT_ID (plus TEST_DIRECT_ROOM_ID for the direct-call test).
import crypto from "node:crypto";

// E2E_FRONTEND_PORT: another port for the page when 5173 is taken by some other dev server on this PC.
export const LOCAL_PORTS = { backend: 5000, frontend: Number(process.env.E2E_FRONTEND_PORT) || 5173, mongo: 27018 };
export const LOCAL_MONGO_URI = `mongodb://127.0.0.1:${LOCAL_PORTS.mongo}/hcc_e2e`;

const CRED_KEYS = [
  "TEST_DOCTOR_EMAIL",
  "TEST_DOCTOR_PASSWORD",
  "TEST_PATIENT_EMAIL",
  "TEST_PATIENT_PASSWORD",
];

const LOGIN_ROLES = ["PATIENT", "DOCTOR", "ADMIN"];

const rand = (n = 6) => crypto.randomBytes(n).toString("hex");

export function resolveEnv() {
  const staging = Boolean(process.env.E2E_BASE_URL);
  const baseURL = staging
    ? process.env.E2E_BASE_URL.replace(/\/+$/, "")
    : `http://localhost:${LOCAL_PORTS.frontend}`;

  if (staging) {
    const required = [...CRED_KEYS, "TEST_APPOINTMENT_ID"];
    const missing = required.filter((k) => !process.env[k]);
    if (missing.length) {
      throw new Error(
        `E2E_BASE_URL is set, so these must be provided too: ${missing.join(", ")}`,
      );
    }
  } else {
    // Throwaway local DB only — safe to generate per-run credentials.
    process.env.TEST_DOCTOR_EMAIL ||= `e2e-doctor-${rand()}@e2e.invalid`;
    process.env.TEST_PATIENT_EMAIL ||= `e2e-patient-${rand()}@e2e.invalid`;
    process.env.TEST_DOCTOR_PASSWORD ||= `${rand(10)}Aa1!`;
    process.env.TEST_PATIENT_PASSWORD ||= `${rand(10)}Aa1!`;
    // Admin panel (Phase 3) tests — optional even locally (they self-skip
    // via test.skip if unset, same pattern as TEST_DIRECT_ROOM_ID), but
    // always generated here so they run by default.
    process.env.TEST_ADMIN_EMAIL ||= `e2e-admin-${rand()}@e2e.invalid`;
    process.env.TEST_ADMIN_PASSWORD ||= `${rand(10)}Aa1!`;
    // A second set of accounts for login-landing.spec.js, which signs in through the form in every test: on the shared
    // accounts those sign-ins, added to the other specs' own, pass the backend's limit (10 per email per 15 minutes).
    for (const who of LOGIN_ROLES) {
      process.env[`TEST_LOGIN_${who}_EMAIL`] ||= `e2e-login-${who.toLowerCase()}-${rand()}@e2e.invalid`;
      process.env[`TEST_LOGIN_${who}_PASSWORD`] ||= `${rand(10)}Aa1!`;
    }
  }

  return { staging, baseURL };
}

// The sign-in tests' own accounts (local mode only; elsewhere those tests use the TEST_* accounts).
export function loginAccounts() {
  return Object.fromEntries(LOGIN_ROLES.map((who) => [
    who.toLowerCase(),
    { email: process.env[`TEST_LOGIN_${who}_EMAIL`], password: process.env[`TEST_LOGIN_${who}_PASSWORD`] },
  ]));
}

export function credentials() {
  return {
    doctor: {
      email: process.env.TEST_DOCTOR_EMAIL,
      password: process.env.TEST_DOCTOR_PASSWORD,
    },
    patient: {
      email: process.env.TEST_PATIENT_EMAIL,
      password: process.env.TEST_PATIENT_PASSWORD,
    },
    // Only meaningful when both are actually set (local mode auto-generates
    // them; staging leaves them undefined unless explicitly provided) —
    // admin tests check for this and skip themselves otherwise.
    admin:
      process.env.TEST_ADMIN_EMAIL && process.env.TEST_ADMIN_PASSWORD
        ? { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD }
        : null,
  };
}
