// Offer collision in a real browser, with the page's own helper
// (frontend/src/utils/offerGlare.js): the patient gives way and answers the
// doctor, and the patient's camera and mic are still sent - also when the
// doctor has neither.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { test, expect } from "@playwright/test";

const helper = fs
  .readFileSync(fileURLToPath(new URL("../../frontend/src/utils/offerGlare.js", import.meta.url)), "utf8")
  .replace(/^export /gm, "");

for (const doctorHasMedia of [true, false]) {
  for (const arrives of ["during createOffer", "during setLocalDescription"]) {
    test(`patient gives way ${arrives}, doctor ${doctorHasMedia ? "with" : "without"} camera and mic`, async ({ page }) => {
      await page.setContent("<p>glare</p>");
      await page.addScriptTag({ content: `${helper}\nwindow.makeLocalOffer = makeLocalOffer;` });
      const result = await page.evaluate(
        async ({ doctorHasMedia, late }) => {
          const media = () => {
            const canvas = document.createElement("canvas");
            canvas.getContext("2d").fillRect(0, 0, 10, 10);
            const video = canvas.captureStream(5).getVideoTracks()[0];
            const audio = new AudioContext().createMediaStreamDestination().stream.getAudioTracks()[0];
            return [audio, video];
          };
          const doctor = new RTCPeerConnection();
          const patient = new RTCPeerConnection();
          if (doctorHasMedia) media().forEach((t) => doctor.addTrack(t));
          else ["audio", "video"].forEach((k) => doctor.addTransceiver(k, { direction: "recvonly" }));
          media().forEach((t) => patient.addTrack(t));

          const theirs = await doctor.createOffer();
          await doctor.setLocalDescription(theirs);
          const stashes = late ? [null, theirs] : [theirs];
          const made = await window.makeLocalOffer({
            pc: patient,
            takeStash: () => stashes.shift() ?? null,
            rollback: async (pc) => (await pc.setLocalDescription({ type: "rollback" }), true),
            restash: () => {},
          });
          await patient.setRemoteDescription(made.stashed);
          await patient.setLocalDescription(await patient.createAnswer());
          await doctor.setRemoteDescription(patient.localDescription);
          return {
            outcome: made.outcome,
            states: [doctor.signalingState, patient.signalingState],
            patientSends: patient
              .getTransceivers()
              .filter((t) => t.sender.track && /send/.test(t.currentDirection))
              .map((t) => t.sender.track.kind)
              .sort(),
          };
        },
        { doctorHasMedia, late: arrives === "during setLocalDescription" },
      );
      expect(result).toEqual({ outcome: "yield", states: ["stable", "stable"], patientSends: ["audio", "video"] });
    });
  }
}
