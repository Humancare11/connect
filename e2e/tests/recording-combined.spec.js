// Consultation recording together with the in-call permission help, on the real call pages. Opt-in: needs
//   VITE_RTC_INCALL_PERMISSION_HELP=1 VITE_RTC_PRECALL_BLOCK=0 CONSULTATION_RECORDING_ENABLED=true
//   RECORDING_E2E_OUT=<empty folder>  NODE_OPTIONS=--require "<repo>/e2e/helpers/recording-fake-s3-preload.cjs"
//   and ffmpeg + ffprobe (FFMPEG_PATH / FFPROBE_PATH, or on PATH).
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { request } from "@playwright/test";
import { DOCTOR_STATE, PATIENT_STATE } from "../global-setup.js";
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { createFreshAppointment } from "../helpers/directRoomSeed.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";

const OUT = process.env.RECORDING_E2E_OUT || "";
const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The finished recording of one call (keys are recordings__<kind>__<refId>__...).
async function savedRecording(refId) {
  const find = () => (fs.existsSync(OUT) ? fs.readdirSync(OUT).filter((f) => f.includes(refId)) : []);
  await expect.poll(() => find().length, { timeout: 60_000, message: "recording file saved" }).toBeGreaterThan(0);
  await wait(1000);
  expect(find(), "one part").toHaveLength(1);
  return path.join(OUT, find()[0]);
}

function duration(file) {
  const res = spawnSync(FFMPEG, ["-hide_banner", "-i", file, "-f", "null", "-"], { encoding: "utf8" });
  const last = [...res.stderr.matchAll(/time=(\d+):(\d+):(\d+\.\d+)/g)].pop();
  return Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
}

// Pictures actually saved. A recorder whose drawing clock does not run saves sound and only one or two pictures.
function videoFrames(file) {
  const out = execFileSync(FFPROBE, ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", file], { encoding: "utf8" });
  return Number.parseInt(out, 10) || 0;
}

// Average colour of the doctor's corner picture (see consultationRecorder.js draw(): 26% of 960x540, bottom right).
function doctorCorner(file, atSec) {
  const rgb = execFileSync(FFMPEG, ["-v", "error", "-i", file, "-ss", String(atSec), "-frames:v", "1",
    "-vf", "crop=180:130:733:393,scale=1:1:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"]);
  return { r: rgb[0], g: rgb[1], b: rgb[2] };
}

function meanVolumeDb(file, fromSec, toSec) {
  const res = spawnSync(FFMPEG, ["-hide_banner", "-i", file, "-af", `atrim=${fromSec}:${toSec},volumedetect`, "-vn", "-f", "null", "-"], { encoding: "utf8" });
  const mean = res.stderr.match(/mean_volume:\s*(-?[\d.]+|-inf) dB/);
  return mean && mean[1] !== "-inf" ? Number(mean[1]) : -Infinity;
}

test.describe("recording with permission help", () => {
  test.skip(!OUT, "opt-in: set RECORDING_E2E_OUT (see the top of this file)");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(200_000));

  test("direct call: camera blocked at join, Allow mid-call -> doctor's video and patient's voice are recorded", async ({ browser, baseURL }) => {
    const api = await request.newContext({ baseURL });
    const login = await api.post("/api/auth/admin-login", {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    expect(login.ok()).toBeTruthy();
    const res = await api.post("/api/direct-video-room", { data: { note: "recording perm help", expiresInHours: 24 } });
    const { room, doctorPin, patientPin } = await res.json();
    const doctor = await newParty(browser, "doctor", null, baseURL);
    const patient = await newParty(browser, "patient", null, baseURL);
    const join = async (page, pin) => {
      await page.goto(`/direct-video-call/${room.roomId}`);
      await page.locator(".dvcall-pin-boxes input").first().click();
      await page.keyboard.type(pin);
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: /Join now/ }).click();
    };
    try {
      // The doctor's camera (not the mic) is blocked, like a blocked site setting.
      await doctor.context.clearPermissions();
      await doctor.page.addInitScript(() => {
        delete window.HTMLUserMediaElement;
        window.__blockVideo = true;
        const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = (c) =>
          c?.video && window.__blockVideo ? Promise.reject(new DOMException("Permission denied (e2e)", "NotAllowedError")) : real(c);
      });
      await join(doctor.page, doctorPin);
      await join(patient.page, patientPin);

      const banner = doctor.page.getByTestId("permission-help");
      await expect(banner).toBeVisible({ timeout: 40_000 });
      await expect(doctor.page.locator(".recording-notice")).toContainText("Recording", { timeout: 40_000 });
      await expect(patient.page.locator(".recording-notice")).toContainText("This consultation is recorded");
      // Mute the doctor, so any sound in the file is the patient's voice.
      await doctor.page.getByTitle("Mute microphone").click();
      await wait(12_000);

      await doctor.page.evaluate(() => {
        window.__blockVideo = false;
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect(banner).toBeHidden({ timeout: 30_000 });
      await waitForVideoFlowing(patient.page, { timeoutMs: 40_000, label: "patient sees doctor after allow" });
      await expect(doctor.page.getByTitle("Unmute")).toBeVisible();
      const doctorAudioOn = await doctor.page.evaluate(() =>
        window.__e2e.pcs.some((pc) => pc.getSenders().some((s) => s.track?.kind === "audio" && s.track.readyState === "live" && s.track.enabled)),
      );
      expect(doctorAudioOn, "doctor stays muted after Allow").toBe(false);
      await wait(20_000);

      await doctor.page.getByTitle("Leave call").click();
      await doctor.page.getByRole("button", { name: "Leave", exact: true }).click();

      const file = await savedRecording(room.roomId);
      const length = duration(file);
      const before = doctorCorner(file, 4);
      const after = doctorCorner(file, length - 5);
      console.log(`[recording] length=${length}s corner before=${JSON.stringify(before)} after=${JSON.stringify(after)} volume=${meanVolumeDb(file, 0, length)}dB`);
      expect(length).toBeGreaterThan(30);
      expect(videoFrames(file), "moving picture, not a frozen one").toBeGreaterThan(length * 5);
      expect(before.g, "no doctor video while blocked").toBeLessThan(70);
      expect(after.g, "doctor's video after Allow (the fake camera is green)").toBeGreaterThan(90);
      expect(meanVolumeDb(file, length - 18, length), "patient's voice after Allow").toBeGreaterThan(-60);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });

  test("appointment call: while the doctor shares their screen, the doctor's voice is still recorded", async ({ browser, baseURL }) => {
    const { appointmentId } = await createFreshAppointment({
      mongoUri: LOCAL_MONGO_URI,
      doctorEmail: process.env.TEST_DOCTOR_EMAIL,
      patientEmail: process.env.TEST_PATIENT_EMAIL,
    });
    const url = `/video-call/${appointmentId}`;
    const doctor = await newParty(browser, "doctor", DOCTOR_STATE, baseURL);
    const patient = await newParty(browser, "patient", PATIENT_STATE, baseURL);
    try {
      // A plain red "screen", with no sound, as a real screen share has none.
      await doctor.page.addInitScript(() => {
        navigator.mediaDevices.getDisplayMedia = async () => {
          const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 360 });
          const ctx = canvas.getContext("2d");
          setInterval(() => {
            ctx.fillStyle = "#c00";
            ctx.fillRect(0, 0, 640, 360);
          }, 100);
          return canvas.captureStream(10);
        };
      });
      await Promise.all([
        doctor.page.goto(url, { waitUntil: "domcontentloaded" }),
        patient.page.goto(url, { waitUntil: "domcontentloaded" }),
      ]);
      await expect(doctor.page.locator(".recording-notice")).toContainText("Recording", { timeout: 60_000 });
      // Mute the patient, so any sound in the file is the doctor's voice.
      await patient.page.getByTitle("Mute microphone").click();
      await doctor.page.getByTitle("Share screen").click();
      await wait(25_000);

      await doctor.page.getByTitle("Leave or complete appointment").click();
      await doctor.page.locator(".hc-vc__confirm-btn--danger", { hasText: "Leave Call" }).click();

      const file = await savedRecording(appointmentId);
      const length = duration(file);
      expect(videoFrames(file), "moving picture, not a frozen one").toBeGreaterThan(length * 5);
      const corner = doctorCorner(file, length - 5);
      const volume = meanVolumeDb(file, length - 18, length);
      console.log(`[recording] length=${length}s corner=${JSON.stringify(corner)} volume=${volume}dB`);
      expect(corner.r, "the shared screen is in the corner").toBeGreaterThan(150);
      expect(volume, "doctor's voice during screen share").toBeGreaterThan(-60);
    } finally {
      await doctor.context.close();
      await patient.context.close();
    }
  });
});
