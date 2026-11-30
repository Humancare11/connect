// A socket that signals while it is not in the appointment room: the client
// must not send early, must get back in when the server says so, and must not
// fight an eviction.
import fs from "node:fs";
import path from "node:path";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createFreshAppointment } from "../helpers/directRoomSeed.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { dropSocket, ensureBackendUp, waitForSocketConnected } from "../helpers/resilience.js";

const NOT_IN_ROOM = /signaling-error.*not_in_room/;

async function setup(browser, baseURL) {
  const { appointmentId } = await createFreshAppointment({
    mongoUri: LOCAL_MONGO_URI,
    doctorEmail: process.env.TEST_DOCTOR_EMAIL,
    patientEmail: process.env.TEST_PATIENT_EMAIL,
  });
  const url = `/video-call/${appointmentId}`;
  const parties = [];
  const open = async (role, state) => {
    const party = await newParty(browser, role, state, baseURL);
    parties.push(party);
    await party.page.goto(url, { waitUntil: "domcontentloaded" });
    return party;
  };
  const doctor = await open("doctor", DOCTOR_STATE);
  const patient = await open("patient", PATIENT_STATE);
  const flowing = (a, b, label) =>
    Promise.all([
      waitForVideoFlowing(a.page, { timeoutMs: 45_000, label: `${label}: ${a.role}` }),
      waitForVideoFlowing(b.page, { timeoutMs: 45_000, label: `${label}: ${b.role}` }),
    ]);
  const close = async (name) => {
    fs.mkdirSync("test-results", { recursive: true });
    for (const [i, party] of parties.entries()) {
      fs.writeFileSync(path.join("test-results", `recovery-${name}-${i}-${party.role}.log`), await party.logs.text());
      await party.context.close();
    }
  };
  return { appointmentId, doctor, patient, open, flowing, close };
}

// The server drops the socket from the room; the page is not told.
const leaveBehindTheAppsBack = (page, appointmentId) =>
  page.evaluate(async (id) => {
    const socket = (await import("/src/socket.js")).default;
    socket.emit("leave-appointment-room", { appointmentId: id });
  }, appointmentId);

test.describe("signaling recovery", () => {
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(300_000);
    await ensureBackendUp();
  });

  test("out of the room without knowing: rejoins and the call comes back", async ({ browser, baseURL }) => {
    const call = await setup(browser, baseURL);
    try {
      await call.flowing(call.doctor, call.patient, "first join");
      await leaveBehindTheAppsBack(call.patient.page, call.appointmentId);
      await expect
        .poll(() => call.patient.logs.count(/signaling_not_in_room_rejoining/), { timeout: 45_000 })
        .toBeGreaterThan(0);
      await call.flowing(call.doctor, call.patient, "after the rejoin");
      // The rejections stop once it is back in.
      const refused = await call.patient.logs.count(NOT_IN_ROOM);
      await call.patient.page.waitForTimeout(8000);
      expect(await call.patient.logs.count(NOT_IN_ROOM)).toBe(refused);
      expect(await call.patient.logs.count(/signaling_rejoin_exhausted/)).toBe(0);
    } finally {
      await call.close("left-behind");
    }
  });

  test("socket dropped again and again while the doctor refreshes: nothing is sent early", async ({
    browser,
    baseURL,
  }) => {
    const call = await setup(browser, baseURL);
    try {
      await call.flowing(call.doctor, call.patient, "first join");
      for (let i = 0; i < 3; i += 1) {
        await call.doctor.page.waitForTimeout(7000);
        await call.doctor.page.reload({ waitUntil: "domcontentloaded" });
        // While the new connection is being negotiated.
        for (let drop = 0; drop < 3; drop += 1) {
          await call.patient.page.waitForTimeout(900);
          await dropSocket(call.patient.page);
          await waitForSocketConnected(call.patient.page);
        }
      }
      await call.flowing(call.doctor, call.patient, "after the drops");
      expect(await call.patient.logs.count(NOT_IN_ROOM)).toBe(0);
      expect(await call.doctor.logs.count(NOT_IN_ROOM)).toBe(0);
    } finally {
      await call.close("drops");
    }
  });

  test("replaced by a second tab: the first one does not rejoin", async ({ browser, baseURL }) => {
    const call = await setup(browser, baseURL);
    try {
      await call.flowing(call.doctor, call.patient, "first join");
      const second = await call.open("patient", PATIENT_STATE);
      await call.flowing(call.doctor, second, "second tab");
      const joins = () => call.patient.logs.count(/appointment_room_join_requested/);
      const before = await joins();
      await call.patient.page.waitForTimeout(10_000);
      expect(await joins()).toBe(before);
      expect(await call.patient.logs.count(/signaling_not_in_room_rejoining/)).toBe(0);
      expect(await second.logs.count(/duplicate-session|signaling_not_in_room_rejoining/)).toBe(0);
      await call.flowing(call.doctor, second, "still the second tab");
    } finally {
      await call.close("second-tab");
    }
  });
});
