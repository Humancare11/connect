// Appointment call: late signaling from a replaced connection does not cause
// another rebuild (VITE_RTC_STALE_SIGNAL_GUARD=1). Production case: appointment
// dbba13, 6-7 rebuilds and two Retry taps.
import { expect, simulateStall, test, waitForRetryButton } from "../helpers/harness.js";

const ON = /^(1|true|on|yes)$/i.test(String(process.env.VITE_RTC_STALE_SIGNAL_GUARD ?? "").trim());
const ORPHAN_REBUILD = /requestPcRebuild:START.*orphaned_answer/;

// The offer ids this page sent, oldest first (from its RETRY-DEBUG lines).
async function sentOfferIds(party) {
  const text = await party.logs.text();
  return [...text.matchAll(/createAndSendOffer:offer_sent.*?"offerId":"([^"]+)"/g)].map((m) => m[1]);
}

// Hands the page a "video-answer" as if the server had relayed it.
async function deliverAnswer(page, offerId) {
  const h = await page.evaluateHandle(async () => (await import("/src/socket.js")).default);
  try {
    await h.evaluate((s, id) => {
      const answer = { type: "answer", sdp: "v=0\r\n" };
      s.listeners("video-answer").forEach((fn) => fn({ appointmentId: "x", answer, offerId: id }));
    }, offerId);
  } finally {
    await h.dispose();
  }
}

test.describe("appointment call: stale signal guard", () => {
  test.skip(!ON, "VITE_RTC_STALE_SIGNAL_GUARD is off");
  test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(150_000));

  test("patient taps Retry twice: both recover and no orphaned-answer rebuild", async ({ call }) => {
    const { doctor, patient } = call;
    await call.joinBoth();
    for (let i = 1; i <= 2; i++) {
      await simulateStall(patient.page);
      const btn = await waitForRetryButton(patient.page);
      await btn.click();
      await call.bothRecovered(20_000, `after patient Retry ${i}`);
    }
    await patient.page.waitForTimeout(8_000);
    expect(await patient.logs.count(ORPHAN_REBUILD), "patient orphaned-answer rebuilds").toBe(0);
    expect(await doctor.logs.count(ORPHAN_REBUILD), "doctor orphaned-answer rebuilds").toBe(0);
  });

  test("a late answer for an offer of the replaced connection is dropped, no rebuild", async ({ call }) => {
    const { patient } = call;
    await call.joinBoth();
    await simulateStall(patient.page);
    const btn = await waitForRetryButton(patient.page);
    await btn.click();
    await call.bothRecovered(20_000, "after patient Retry");

    const ids = await sentOfferIds(patient);
    expect(ids.length, "offers sent by the patient").toBeGreaterThan(1);
    const before = await patient.logs.count(/requestPcRebuild:START/);
    await deliverAnswer(patient.page, ids[0]); // the first connection's first offer
    await expect.poll(() => patient.logs.has(/STALE_retired_offer_dropped/), { timeout: 5_000 }).toBe(true);
    await patient.page.waitForTimeout(8_000);
    expect(await patient.logs.count(/requestPcRebuild:START/), "no rebuild after the late answer").toBe(before);
    await call.bothFlowing(10_000, "still flowing");
  });
});
