// The call timer must count without making the whole call screen render again every second.
// Counted in a real browser: the number of times the page component itself renders while the timer runs for a few seconds.
// Run from frontend/:  node --test tests/e2e/videoCall/callTimer.e2e.test.mjs
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startCallStack, waitConnected, skipReason } from "./callStack.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WATCH_MS = 6000;
const MAX_PAGE_RENDERS = 3; // the page may render for its own reasons (stats, state changes); once per second is the bug

const seconds = (text) => text.split(":").map(Number).reduce((total, part) => total * 60 + part, 0);
const timerText = (page) => page.locator(".hc-vc__timer span").first().innerText({ timeout: 15000 });

async function watch(page, pageComponent) {
  await page.waitForFunction(() => document.querySelector(".hc-vc__timer span"), null, { timeout: 30000 });
  await sleep(2000);
  const before = { text: await timerText(page), renders: await page.evaluate(() => ({ ...window.__renders })) };
  await sleep(WATCH_MS);
  const after = { text: await timerText(page), renders: await page.evaluate(() => ({ ...window.__renders })) };
  const count = (r, name) => r[name] || 0;
  return {
    counted: seconds(after.text) - seconds(before.text),
    pageRenders: count(after.renders, pageComponent) - count(before.renders, pageComponent),
  };
}

const check = (result) => {
  assert.ok(result.counted >= WATCH_MS / 1000 - 1 && result.counted <= WATCH_MS / 1000 + 2, `the timer still counts (it advanced ${result.counted} s in ${WATCH_MS / 1000} s)`);
  assert.ok(result.pageRenders <= MAX_PAGE_RENDERS, `the call screen did not render every second (${result.pageRenders} renders in ${WATCH_MS / 1000} s)`);
};

describe("call timer, appointment", { skip: skipReason || false }, () => {
  let s;
  before(async () => { s = await startCallStack(); });
  after(async () => { await s?.stop(); });

  test("the doctor's timer counts and the call screen does not render again every second", async () => {
    const id = s.stack.ids.appointmentId;
    const patient = await s.open("patient", `/video-call/${id}`, "?role=user");
    const doctor = await s.open("doctor", `/video-call/${id}`, "?role=doctor", { countRenders: true });
    await Promise.all([waitConnected(patient), waitConnected(doctor)]);
    check(await watch(doctor, "VideoCall"));
  });
});

describe("call timer, direct", { skip: skipReason || false }, () => {
  let s;
  before(async () => { s = await startCallStack(); });
  after(async () => { await s?.stop(); });

  test("the timer counts and the call screen does not render again every second", async () => {
    const join = async (name, options) => {
      const page = await s.open(`guest-${name}`, `/direct-video-call/${s.stack.ids.directRoomId}`, "", options);
      await page.getByLabel("Your name").fill(name);
      await page.getByRole("button", { name: "Join now" }).click();
      return page;
    };
    const host = await join("Host", { countRenders: true });
    const guest = await join("Guest");
    await Promise.all([waitConnected(host), waitConnected(guest)]);
    check(await watch(host, "DirectVideoCall"));
  });
});
