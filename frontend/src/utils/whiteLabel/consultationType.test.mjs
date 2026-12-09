import { test } from "node:test";
import assert from "node:assert/strict";
import { consultationTypeLabel, visitLine } from "./consultationType.js";

test("labels the three types and falls back to video", () => {
  assert.equal(consultationTypeLabel("house-call"), "House call");
  assert.equal(consultationTypeLabel("in-clinic"), "Clinic visit");
  assert.equal(consultationTypeLabel("video"), "Video consultation");
  assert.equal(consultationTypeLabel(undefined), "Video consultation");
  assert.equal(consultationTypeLabel("teleport"), "Video consultation");
});

test("the visit line shows the address or the clinic", () => {
  assert.equal(visitLine("house-call", { address: "12 MG Road" }), "12 MG Road");
  assert.equal(visitLine("in-clinic", { clinicName: "Pune Care", clinicAddress: "1 FC Road" }), "Pune Care, 1 FC Road");
  assert.equal(visitLine("video", { address: "x" }), "");
  assert.equal(visitLine("house-call", null), "");
});
