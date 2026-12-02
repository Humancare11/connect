// Captions must not make the whole call screen render again. Real VideoCall in a real browser with the transcript feature on: the doctor
// chooses to read Spanish, the other side's captions (handed to the page as if the server sent them) change the subtitle again and again,
// and we count how many times the call page itself renders meanwhile. Before the captions got their own components every change of the
// engine's state rendered the whole page.
// Run from frontend/:  node --test tests/e2e/videoCall/captionsRender.e2e.test.mjs
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { startCallStack, waitConnected, skipReason } from "./callStack.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX_PAGE_RENDERS = 3; // the page may render for its own reasons; one render per caption is the bug (12 changes below)

describe("captions and the call screen", { skip: skipReason || false }, () => {
  let s;
  before(async () => { s = await startCallStack({ transcription: true }); });
  after(async () => { await s?.stop(); });

  test("12 caption changes update the subtitle but do not render the call page again", async () => {
    const id = s.stack.ids.appointmentId;
    const patient = await s.open("patient", `/video-call/${id}`, "?role=user");
    const doctor = await s.open("doctor", `/video-call/${id}`, "?role=doctor", { countRenders: true });
    await Promise.all([waitConnected(patient), waitConnected(doctor)]);
    await doctor.locator(".hc-tr__badge").waitFor({ timeout: 30000 }); // the transcript feature is on and running on this page

    // read Spanish (so the other person's captions show up as subtitles)
    await doctor.getByRole("button", { name: /Language/ }).click();
    await doctor.getByRole("radio", { name: /^Spanish/ }).click();
    await doctor.waitForFunction(() => document.querySelector(".hc-tr__panel, [role=dialog], .hc-tr")); // the panel is up
    await doctor.getByRole("button", { name: "Close the language panel" }).click();
    await sleep(1500);

    const before = await doctor.evaluate(() => ({ ...window.__renders }));
    for (let i = 0; i < 6; i += 1) {
      for (const final of [false, true]) {
        await doctor.evaluate(([appointmentId, n, isFinal]) => window.__receive("caption", {
          appointmentId, id: `c${n}`, from: "patient", final: isFinal, text: `sentence ${n}`, srcLang: "en", conf: 0.95, tr: { es: `Frase ${n}` }, at: Date.now(),
        }), [id, i, final]);
        await sleep(150);
      }
    }
    await doctor.getByText(/Frase \d/).first().waitFor({ timeout: 5000 }); // the subtitle really did change
    await sleep(500);
    const after = await doctor.evaluate(() => ({ ...window.__renders }));
    const pageRenders = (after.VideoCall || 0) - (before.VideoCall || 0);
    assert.ok(pageRenders <= MAX_PAGE_RENDERS, `the call page rendered ${pageRenders} times for 12 caption changes`);
  });
});
