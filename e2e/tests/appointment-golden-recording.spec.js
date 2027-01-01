// Golden recording of the appointment call (VideoCall.jsx) as it works today: join, offer, mute, camera, chat,
// refresh, Retry, leave, rejoin and closing the tab. The backend writes every Socket.IO event it receives or sends
// (helpers/socket-recorder-preload.cjs); this test turns that into per-step, per-role lists of messages (event +
// payload shape), their order and a few timer-driven gaps, and compares them with golden/appointment-call.<profile>.json.
//
// Direct call v2 (Phase 0 safety net): every later phase must still match this file. A failure names the step, the
// role and the message that is new, missing, reordered or off-time.
//
// Opt-in (skipped without the recorder):
//   E2E_SOCKET_LOG=<file>  NODE_OPTIONS=--require "<repo>/e2e/helpers/socket-recorder-preload.cjs"
//   E2E_GOLDEN_PROFILE=production|uat  (which flag set the stack was started with; default production)
//   E2E_GOLDEN_UPDATE=1    write the golden file from this run instead of comparing
//   E2E_GOLDEN_UPDATE=merge  widen the existing golden file with this run (same code, another run)
// Run it alone: npx playwright test tests/appointment-golden-recording.spec.js
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createFreshAppointment } from "../helpers/directRoomSeed.js";
import {
  bothRecovered,
  expect,
  newParty,
  passGate,
  simulateStall,
  test,
  waitForRetryButton,
  waitForVideoFlowing,
} from "../helpers/harness.js";
import {
  compareWithGolden,
  describeRun,
  firstAfter,
  medianGap,
  readRecords,
  toGolden,
} from "../helpers/socketGolden.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const LOG = process.env.E2E_SOCKET_LOG;
const PROFILE = (process.env.E2E_GOLDEN_PROFILE || "production").replace(/[^a-z0-9-]/gi, "");
const GOLDEN = path.resolve(here, "..", "golden", `appointment-call.${PROFILE}.json`);
const UPDATE = String(process.env.E2E_GOLDEN_UPDATE || "");

const settle = (page, ms = 3_000) => page.waitForTimeout(ms);

async function waitForRecord(pred, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (readRecords(LOG).some(pred)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`recording never showed: ${label}`);
}

function measureTimers(records, roles, steps) {
  const at = (name) => steps.find((s) => s.name === name)?.at;
  const roleOf = (r) => roles.get(r.sid);
  const is = (role, dir, event) => (r) => roleOf(r) === role && r.dir === dir && r.event === event;
  const gap = (from, to) => (from && to ? to.at - from.at : undefined);
  const timers = {};

  const patientPeerJoined = firstAfter(records, at("join"), is("patient", "out", "peer-joined"));
  if (patientPeerJoined) {
    timers["join: patient's first video-offer after it hears peer-joined"] = gap(
      patientPeerJoined,
      firstAfter(records, patientPeerJoined.at, is("patient", "in", "video-offer")),
    );
  }
  timers["call-stats interval, doctor"] = medianGap(records, is("doctor", "in", "call-stats"));
  timers["call-stats interval, patient"] = medianGap(records, is("patient", "in", "call-stats"));

  const refreshDrop = firstAfter(records, at("refresh"), is("patient", "in", "<disconnect>"));
  if (refreshDrop) {
    timers["refresh: doctor hears peer-socket-down after the patient's socket drops"] = gap(
      refreshDrop,
      firstAfter(records, refreshDrop.at, is("doctor", "out", "peer-socket-down")),
    );
  }

  const retryAt = at("retry-click");
  const retrySignal = firstAfter(
    records,
    retryAt,
    (r) => roleOf(r) === "patient" && r.dir === "in" && ["request-peer-rebuild", "video-offer", "ice-restart-request"].includes(r.event),
  );
  if (retrySignal) timers[`retry: patient's first ${retrySignal.event} after the Retry tap`] = retrySignal.at - retryAt;

  const leave = firstAfter(records, at("leave"), is("patient", "in", "leave-appointment-room"));
  if (leave) {
    timers["leave: doctor hears participant-left after the patient leaves"] = gap(
      leave,
      firstAfter(records, leave.at, is("doctor", "out", "participant-left")),
    );
  }

  const closeDrop = firstAfter(records, at("close"), is("patient", "in", "<disconnect>"));
  if (closeDrop) {
    timers["close: doctor hears participant-left after the patient's tab closes"] = gap(
      closeDrop,
      firstAfter(records, closeDrop.at, is("doctor", "out", "participant-left")),
    );
  }
  for (const [k, v] of Object.entries(timers)) if (v === undefined) delete timers[k];
  return timers;
}

test.describe("appointment call golden recording", () => {
  test.skip(!LOG, "E2E_SOCKET_LOG is not set (the socket recorder is not loaded into the backend)");

  test("socket traffic matches today's recording", async ({ browser, baseURL }, testInfo) => {
    testInfo.setTimeout(480_000);
    const { appointmentId } = await createFreshAppointment({
      mongoUri: LOCAL_MONGO_URI,
      doctorEmail: process.env.TEST_DOCTOR_EMAIL,
      patientEmail: process.env.TEST_PATIENT_EMAIL,
    });
    const url = `/video-call/${appointmentId}`;
    const steps = [];
    const mark = (name) => steps.push({ name, at: Date.now() });
    const joined = (role) => (r) => r.dir === "in" && r.event === "join-appointment-room" && r.args?.[0]?.appointmentId === appointmentId && (r.args[0].role === "doctor") === (role === "doctor");

    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    let patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      // join + offer: doctor first, then the patient, so the order is the same every run.
      mark("join");
      await doctor.page.goto(url, { waitUntil: "domcontentloaded" });
      await passGate(doctor.page);
      await waitForRecord(joined("doctor"), 30_000, "doctor join-appointment-room");
      await settle(doctor.page, 2_000);
      await patient.page.goto(url, { waitUntil: "domcontentloaded" });
      await passGate(patient.page);
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient" }),
      ]);
      await settle(patient.page, 4_000);

      mark("mute");
      await patient.page.getByTitle("Mute microphone").click();
      await settle(patient.page, 2_000);
      await patient.page.getByTitle("Unmute").click();
      await settle(patient.page, 2_000);

      mark("camera");
      await patient.page.getByTitle("Turn camera off").click();
      await settle(patient.page, 3_000);
      await patient.page.getByTitle("Turn camera on").click();
      await waitForVideoFlowing(doctor.page, { timeoutMs: 20_000, label: "doctor after camera on" });
      await settle(patient.page, 2_000);

      mark("chat");
      await doctor.page.getByTitle("Chat").click();
      await doctor.page.getByPlaceholder("Type a message...").fill("golden recording hello");
      await doctor.page.getByRole("button", { name: "Send message" }).click();
      await waitForRecord((r) => r.dir === "out" && r.event === "appointment-message" && r.args?.[0]?.appointmentId === appointmentId, 15_000, "appointment-message relayed");
      await settle(patient.page, 2_000);

      mark("refresh");
      await patient.page.reload({ waitUntil: "domcontentloaded" });
      await passGate(patient.page);
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor after refresh" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient after refresh" }),
      ]);
      await settle(patient.page, 4_000);

      mark("retry");
      await simulateStall(patient.page);
      const retry = await waitForRetryButton(patient.page);
      mark("retry-click");
      await retry.click();
      await bothRecovered(doctor, patient, 20_000, "after patient Retry");
      await settle(patient.page, 4_000);

      mark("leave");
      await patient.page.getByTitle("Leave call").click();
      await patient.page.locator(".hc-vc__confirm-modal").getByRole("button", { name: "Leave Call" }).click();
      await waitForRecord(
        (r) => r.dir === "out" && r.event === "participant-left" && r.at >= steps.at(-1).at,
        20_000,
        "participant-left after the patient leaves",
      );
      await settle(doctor.page, 3_000);

      mark("rejoin");
      await patient.context.close();
      patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
      await patient.page.goto(url, { waitUntil: "domcontentloaded" });
      await passGate(patient.page);
      await Promise.all([
        waitForVideoFlowing(doctor.page, { timeoutMs: 40_000, label: "doctor after rejoin" }),
        waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient after rejoin" }),
      ]);
      await settle(patient.page, 4_000);

      // Closing the tab: whatever the page sends on its way out, then the server's own grace timer.
      mark("close");
      await patient.context.close();
      await waitForRecord(
        (r) => r.dir === "out" && r.event === "participant-left" && r.at >= steps.at(-1).at,
        60_000,
        "participant-left after the patient's tab closed",
      );
      await settle(doctor.page, 3_000);
      mark("end");
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }

    const records = readRecords(LOG);
    const markers = steps.filter((s) => !["retry-click", "end"].includes(s.name));
    const endAt = steps.find((s) => s.name === "end").at;
    const { description, records: mine, roles } = describeRun(records, appointmentId, markers, { endAt });
    const timers = measureTimers(mine, roles, steps);

    const outDir = testInfo.outputPath();
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "observed.json"), JSON.stringify({ description, timers }, null, 2));

    if (UPDATE === "1" || UPDATE === "merge") {
      const previous = UPDATE === "merge" && fs.existsSync(GOLDEN) ? JSON.parse(fs.readFileSync(GOLDEN, "utf8")) : null;
      fs.mkdirSync(path.dirname(GOLDEN), { recursive: true });
      fs.writeFileSync(GOLDEN, JSON.stringify(toGolden(description, timers, previous), null, 2) + "\n");
      console.log(`[golden] wrote ${path.relative(process.cwd(), GOLDEN)}`);
      return;
    }

    expect(fs.existsSync(GOLDEN), `golden file ${GOLDEN} is missing (record it with E2E_GOLDEN_UPDATE=1)`).toBe(true);
    const golden = JSON.parse(fs.readFileSync(GOLDEN, "utf8"));
    const problems = compareWithGolden(golden, description, timers);
    expect(problems, `appointment call traffic differs from ${path.basename(GOLDEN)}:\n${problems.join("\n")}`).toEqual([]);
  });
});
