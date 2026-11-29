// Page refreshes in an appointment call, in every order: the call must connect
// every time. A connection that never receives an offer ("new" for ever) was
// seen on UAT after a few refreshes. Runs on builds with adaptive video on or off.
import fs from "node:fs";
import path from "node:path";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom, createFreshAppointment } from "../helpers/directRoomSeed.js";
import { expect, newParty, overrideGetUserMedia, test, waitForVideoFlowing } from "../helpers/harness.js";
import { ensureBackendUp } from "../helpers/resilience.js";

const RECOVER_MS = 45_000;

async function setup(browser, baseURL, { patientCameraDelayMs = 0 } = {}) {
  const { appointmentId } = await createFreshAppointment({
    mongoUri: LOCAL_MONGO_URI,
    doctorEmail: process.env.TEST_DOCTOR_EMAIL,
    patientEmail: process.env.TEST_PATIENT_EMAIL,
  });
  const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
  const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
  if (patientCameraDelayMs) {
    await overrideGetUserMedia(patient.page, { kind: "delay", delayMs: patientCameraDelayMs });
  }
  const url = `/video-call/${appointmentId}`;
  const open = (party) => party.page.goto(url, { waitUntil: "domcontentloaded" });
  const refresh = (party) => party.page.reload({ waitUntil: "domcontentloaded" });
  const bothFlowing = (label) =>
    Promise.all([
      waitForVideoFlowing(doctor.page, { timeoutMs: RECOVER_MS, label: `${label}: doctor` }),
      waitForVideoFlowing(patient.page, { timeoutMs: RECOVER_MS, label: `${label}: patient` }),
    ]);
  const close = async (name) => {
    fs.mkdirSync("test-results", { recursive: true });
    for (const party of [doctor, patient]) {
      fs.writeFileSync(path.join("test-results", `refresh-${name}-${party.role}.log`), await party.logs.text());
      await party.context.close();
    }
  };
  return { doctor, patient, open, refresh, bothFlowing, close };
}

const pause = (party, ms) => party.page.waitForTimeout(ms);

// Swallows every offer this page sends until window.__dropOffers is cleared.
const DROP_OFFERS = () => {
  window.__dropOffers = true;
  const send = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    if (window.__dropOffers && typeof data === "string" && data.includes('"video-offer"')) return undefined;
    return send.call(this, data);
  };
};

test.describe("refresh and rejoin", () => {
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(300_000);
    await ensureBackendUp();
  });

  for (const first of ["patient", "doctor"]) {
    for (const gapMs of [300, 2500]) {
      test(`both refresh 4 times, ${gapMs}ms apart, ${first} joins first`, async ({ browser, baseURL }) => {
        const call = await setup(browser, baseURL);
        const order = first === "patient" ? [call.patient, call.doctor] : [call.doctor, call.patient];
        try {
          for (const party of order) await call.open(party);
          for (let i = 0; i < 4; i += 1) {
            for (const party of order) {
              await call.refresh(party);
              await pause(party, gapMs);
            }
          }
          await call.bothFlowing("after the refreshes");
        } finally {
          await call.close(`both-${first}-${gapMs}`);
        }
      });
    }
  }

  test("offers that never arrive: both sides chase the first offer until it connects", async ({ browser, baseURL }) => {
    const call = await setup(browser, baseURL);
    try {
      await call.patient.context.addInitScript(DROP_OFFERS);
      await call.open(call.patient);
      await call.open(call.doctor);
      await expect
        .poll(() => call.doctor.logs.count(/first_offer_overdue/), { timeout: 30_000 })
        .toBeGreaterThan(0);
      // Its own 1s timer may fire just after the doctor's.
      await expect
        .poll(() => call.patient.logs.count(/first_offer_overdue/), { timeout: 15_000 })
        .toBeGreaterThan(0);
      await call.patient.page.evaluate(() => { window.__dropOffers = false; });
      await call.bothFlowing("once offers get through");
    } finally {
      await call.close("lost-offers");
    }
  });

  test("guest call: one side refreshes 5 times, the other stays", async ({ browser, baseURL }) => {
    const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" });
    const host = await newParty(browser, "host", null, baseURL);
    const guest = await newParty(browser, "guest", null, baseURL);
    const join = async (party, name) => {
      await party.page.goto(`/direct-video-call/${roomId}`, { waitUntil: "domcontentloaded" });
      await party.page.getByLabel("Your name").fill(name);
      await party.page.getByRole("button", { name: "Join now" }).click();
    };
    const flowing = (label) =>
      Promise.all([
        waitForVideoFlowing(host.page, { timeoutMs: RECOVER_MS, label: `${label}: host` }),
        waitForVideoFlowing(guest.page, { timeoutMs: RECOVER_MS, label: `${label}: guest` }),
      ]);
    try {
      await join(host, "Host R");
      await join(guest, "Guest R");
      await flowing("first join");
      for (let i = 0; i < 5; i += 1) {
        await pause(guest, 7000);
        await guest.page.reload({ waitUntil: "domcontentloaded" });
        // A reloaded guest may land on the pre-join screen again.
        const name = guest.page.getByLabel("Your name");
        const rejoined = await name.waitFor({ timeout: 5000 }).then(() => true, () => false);
        if (rejoined) {
          await name.fill("Guest R");
          await guest.page.getByRole("button", { name: "Join now" }).click();
        }
      }
      await flowing("after the refreshes");
    } finally {
      for (const party of [host, guest]) {
        fs.writeFileSync(path.join("test-results", `refresh-guest-${party.role}.log`), await party.logs.text());
        await party.context.close();
      }
    }
  });

  // One side stays open while the other refreshes. 7s apart: long enough that
  // the staying side's connection is no longer "freshly built" each time.
  for (const stays of ["patient", "doctor"]) {
    for (const cameraDelayMs of [0, 3000]) {
      const camera = cameraDelayMs ? ", slow patient camera" : "";
      test(`${stays} stays, the other refreshes 5 times${camera}`, async ({ browser, baseURL }) => {
        const call = await setup(browser, baseURL, { patientCameraDelayMs: cameraDelayMs });
        const mover = stays === "patient" ? call.doctor : call.patient;
        try {
          await call.open(call[stays]);
          await call.open(mover);
          await call.bothFlowing("first join");
          for (let i = 1; i <= 5; i += 1) {
            await pause(mover, 7000);
            await call.refresh(mover);
          }
          await call.bothFlowing("after the refreshes");
          expect(await call.doctor.logs.count(/signaling-error.*rate_limited/)).toBe(0);
          expect(await call.patient.logs.count(/signaling-error.*rate_limited/)).toBe(0);
        } finally {
          await call.close(`${stays}-stays-${cameraDelayMs}`);
        }
      });
    }
  }
});
