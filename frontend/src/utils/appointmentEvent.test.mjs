import { test } from "node:test";
import assert from "node:assert/strict";
import { isForOtherAppointment } from "./appointmentEvent.js";

const THIS = "665f00000000000000000001";
const OTHER = "665f00000000000000000002";

test("an update of another appointment is not for this call", () => {
  assert.equal(isForOtherAppointment({ appointmentId: OTHER, status: "complete" }, THIS), true);
  assert.equal(isForOtherAppointment({ appointmentId: OTHER, status: "cancelled" }, THIS), true);
});

test("an update of this appointment is for this call", () => {
  assert.equal(isForOtherAppointment({ appointmentId: THIS, status: "complete" }, THIS), false);
  assert.equal(isForOtherAppointment({ appointmentId: { toString: () => THIS } }, THIS), false);
});

test("an event without an id still counts as this call's own", () => {
  for (const payload of [undefined, null, {}, { status: "complete" }, { appointmentId: null }, { appointmentId: "" }]) {
    assert.equal(isForOtherAppointment(payload, THIS), false);
  }
});
