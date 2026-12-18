import test from "node:test";
import assert from "node:assert/strict";
import { directWaitingView } from "./directCallStatus.js";

const pin = (role) => ({ hasPin: true, role });

test("a lone doctor (first join, status 'connecting') is only waiting, for the patient", () => {
  const v = directWaitingView({ callStatus: "connecting", peerPresent: false, ...pin("doctor"), peerName: "" });
  assert.equal(v.phase, "waiting");
  assert.equal(v.title, "Waiting for the patient to join...");
  assert.equal(v.sub, "Share the meeting link with the other person to begin.");
  assert.equal(v.peerLabel, "Waiting for the patient");
  assert.doesNotMatch(`${v.title} ${v.sub}`, /Both participants are ready/);
});

test("a lone participant after a resumed join (status 'reconnecting') is only waiting, never 'Reconnecting'", () => {
  for (const [role, word] of [["doctor", "patient"], ["patient", "doctor"]]) {
    const v = directWaitingView({ callStatus: "reconnecting", peerPresent: false, ...pin(role), peerName: "" });
    assert.equal(v.title, `Waiting for the ${word} to join...`);
    assert.equal(v.peerLabel, `Waiting for the ${word}`);
    assert.doesNotMatch(`${v.title} ${v.sub}`, /Reconnecting|Restoring/);
  }
});

test("without a PIN role the wording is generic, and 'Guest' is still not shown for an absent peer", () => {
  for (const args of [{ hasPin: false, role: "" }, { hasPin: true, role: "" }]) {
    const v = directWaitingView({ callStatus: "waiting", peerPresent: false, peerName: "", ...args });
    assert.equal(v.title, "Waiting for the other participant to join...");
    assert.equal(v.peerLabel, "Waiting for the other participant");
  }
});

test("with the peer present the texts are the old ones", () => {
  const base = { peerPresent: true, ...pin("doctor") };
  const c = directWaitingView({ ...base, callStatus: "connecting", peerName: "Patient" });
  assert.deepEqual([c.title, c.sub, c.peerLabel], ["Connecting to Patient...", "Both participants are ready. Video starting soon.", "Patient"]);
  assert.equal(directWaitingView({ ...base, callStatus: "connecting", peerName: "" }).title, "Connecting...");
  const r = directWaitingView({ ...base, callStatus: "reconnecting", peerName: "Patient" });
  assert.deepEqual([r.title, r.sub, r.peerLabel], ["Reconnecting...", "Restoring your connection to the call.", "Patient"]);
  assert.equal(directWaitingView({ ...base, callStatus: "waiting", peerName: "Patient" }).title, "Waiting for the other participant to join...");
});

test("a present peer without a name is 'Guest'; connected always shows the peer, whatever peerPresent says", () => {
  assert.equal(directWaitingView({ callStatus: "connecting", peerPresent: true, hasPin: false, role: "", peerName: "" }).peerLabel, "Guest");
  const v = directWaitingView({ callStatus: "connected", peerPresent: false, ...pin("doctor"), peerName: "Patient" });
  assert.deepEqual([v.phase, v.peerLabel, v.title], ["connected", "Patient", ""]);
});

test("the peer leaving puts it back to waiting for the same role", () => {
  const before = directWaitingView({ callStatus: "connecting", peerPresent: true, ...pin("patient"), peerName: "Doctor" });
  const after = directWaitingView({ callStatus: "waiting", peerPresent: false, ...pin("patient"), peerName: "" });
  assert.equal(before.peerLabel, "Doctor");
  assert.equal(after.title, "Waiting for the doctor to join...");
});
