// "Tap to resume audio/video" in the direct call (VITE_RTC_PLAYBACK_FIX).
// The guest's browser is made to refuse playback that no tap started (as iPhone
// Safari does in Low Power Mode): play() rejects with NotAllowedError unless the
// page has a live user activation, and the autoplay attribute is ignored.
import { expect, newParty, test, waitForVideoFlowing } from "../helpers/harness.js";
import { LOCAL_MONGO_URI } from "../helpers/env.js";
import { createDirectRoom } from "../helpers/directRoomSeed.js";

const FIX_ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_PLAYBACK_FIX ?? "").trim());
const BUTTON = "Tap to resume audio/video";

// mode "block": playback starts only from play() inside a user activation, once the
// test has armed it; __pbStart("block") pauses what plays, as a black screen. mode "abort": every play() rejects with AbortError, while the
// autoplay attribute keeps playing as usual (a swapped stream, not a refusal).
const PLAYBACK_POLICY = () => {
  const realPlay = HTMLMediaElement.prototype.play;
  let allowed = new WeakSet();
  window.__pb = { mode: "off", armed: false, rejected: 0, aborted: 0 };
  // Start refusing now: forget earlier plays and stop what is playing (the black screen).
  window.__pbStart = (mode) => {
    allowed = new WeakSet();
    window.__pb.mode = mode;
    if (mode === "block") document.querySelectorAll("video, audio").forEach((el) => el.pause());
  };
  HTMLMediaElement.prototype.play = function play() {
    const pb = window.__pb;
    if (pb.mode === "abort") {
      pb.aborted += 1;
      realPlay.call(this).catch(() => {});
      return Promise.reject(new DOMException("The play() request was interrupted by a new load request.", "AbortError"));
    }
    if (pb.mode === "block" && !(pb.armed && navigator.userActivation?.isActive)) {
      pb.rejected += 1;
      return Promise.reject(new DOMException("play() failed because the user didn't interact with the document first.", "NotAllowedError"));
    }
    allowed.add(this);
    return realPlay.call(this);
  };
  // Playback the page did not start through an allowed play() (the autoplay
  // attribute) is stopped again while blocking.
  document.addEventListener(
    "playing",
    (event) => {
      const el = event.target;
      if (window.__pb.mode === "block" && el instanceof HTMLMediaElement && !allowed.has(el)) el.pause();
    },
    true,
  );
};

const mediaState = (page) =>
  page.evaluate(() => {
    const main = document.querySelector(".hc-vc__main-video");
    const audio = document.querySelector(".hc-vc__stage audio, audio");
    return {
      mainPaused: main ? main.paused : null,
      mainFrames: main?.getVideoPlaybackQuality?.().totalVideoFrames ?? null,
      mainTime: main ? main.currentTime : null,
      audioPaused: audio ? audio.paused : null,
      hasSource: Boolean(main?.srcObject),
    };
  });

async function startCall(browser, baseURL, mode) {
  const { roomId } = await createDirectRoom({ mongoUri: LOCAL_MONGO_URI, status: "active" });
  const host = await newParty(browser, "host", null, baseURL);
  const guest = await newParty(browser, "guest", null, baseURL);
  await guest.context.addInitScript(PLAYBACK_POLICY);
  for (const [p, name] of [[host, "E2E Host"], [guest, "E2E Guest"]]) {
    await p.page.goto(`/direct-video-call/${roomId}`);
    await p.page.getByLabel("Your name").fill(name);
    await p.page.getByRole("button", { name: "Join now" }).click();
  }
  return { host, guest, start: () => guest.page.evaluate((m) => window.__pbStart(m), mode) };
}

async function expectPlaying(page, label) {
  await expect
    .poll(async () => (await mediaState(page)).mainPaused, { timeout: 15_000, message: `${label}: remote video playing` })
    .toBe(false);
  await expect
    .poll(async () => (await mediaState(page)).audioPaused, { timeout: 15_000, message: `${label}: remote audio playing` })
    .toBe(false);
  const first = (await mediaState(page)).mainTime;
  await expect
    .poll(async () => (await mediaState(page)).mainTime, { timeout: 15_000, message: `${label}: video time moves` })
    .toBeGreaterThan(first);
}

async function waitForBlockedButton(page) {
  await expect(page.getByRole("button", { name: BUTTON })).toBeVisible({ timeout: 30_000 });
  const state = await mediaState(page);
  expect(state.mainPaused, "remote video stays paused while blocked").toBe(true);
}

test.describe("tap to resume audio/video", () => {
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("autoplay refused: the button shows, tapping it plays the video and the audio", async ({ browser, baseURL }) => {
    const { host, guest, start } = await startCall(browser, baseURL, "block");
    try {
      await waitForVideoFlowing(guest.page, { timeoutMs: 40_000, label: "guest" });
      // From here on the guest's browser refuses playback no tap started; the page's
      // next play() (here on returning to the page) is refused and the button shows.
      await start();
      await guest.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await waitForBlockedButton(guest.page);
      await guest.page.evaluate(() => {
        window.__pb.armed = true;
      });
      await guest.page.getByRole("button", { name: BUTTON }).click();
      await expectPlaying(guest.page, "after the button");
      await expect(guest.page.getByRole("button", { name: BUTTON })).toBeHidden({ timeout: 10_000 });
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  test("autoplay refused: a tap anywhere on the call also plays the video and the audio", async ({ browser, baseURL }) => {
    test.skip(!FIX_ON, "VITE_RTC_PLAYBACK_FIX is off");
    const { host, guest, start } = await startCall(browser, baseURL, "block");
    try {
      await waitForVideoFlowing(guest.page, { timeoutMs: 40_000, label: "guest" });
      await start();
      await guest.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await waitForBlockedButton(guest.page);
      await guest.page.evaluate(() => {
        window.__pb.armed = true;
      });
      // Not the button: the video area itself.
      await guest.page.locator(".hc-vc__main-video").click({ position: { x: 40, y: 40 } });
      await expectPlaying(guest.page, "after a tap on the video");
      await expect(guest.page.getByRole("button", { name: BUTTON })).toBeHidden({ timeout: 10_000 });
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });

  test("AbortError (stream swapped) never shows the button", async ({ browser, baseURL }) => {
    test.skip(!FIX_ON, "VITE_RTC_PLAYBACK_FIX is off");
    const { host, guest, start } = await startCall(browser, baseURL, "abort");
    try {
      await waitForVideoFlowing(guest.page, { timeoutMs: 40_000, label: "guest" });
      await start();
      // Force more play() calls (each one aborted).
      for (let i = 0; i < 3; i += 1) {
        await guest.page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
        await guest.page.waitForTimeout(1_500);
      }
      const aborted = await guest.page.evaluate(() => window.__pb.aborted);
      expect(aborted, "play() was called and aborted").toBeGreaterThan(0);
      await expect(guest.page.getByRole("button", { name: BUTTON })).toHaveCount(0);
      await expectPlaying(guest.page, "autoplay keeps playing");
    } finally {
      await host.context.close();
      await guest.context.close();
    }
  });
});
