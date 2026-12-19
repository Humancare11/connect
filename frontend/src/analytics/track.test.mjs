import { test } from "node:test";
import assert from "node:assert/strict";
import { track, sanitizeParams, bookingServiceType, ANALYTICS_EVENTS } from "./track.js";

const withWindow = (fn) => {
  const prev = globalThis.window;
  globalThis.window = {};
  try {
    return fn(globalThis.window);
  } finally {
    if (prev === undefined) delete globalThis.window;
    else globalThis.window = prev;
  }
};

test("pushes an allowed event with allowed params to window.dataLayer", () => {
  withWindow((w) => {
    track("payment_success", { payment_provider: "stripe", value: 49, currency: "usd" });
    assert.deepEqual(w.dataLayer, [{ event: "payment_success", payment_provider: "stripe", value: 49, currency: "USD" }]);
  });
});

test("drops personal and health data and any unknown parameter", () => {
  const out = sanitizeParams({
    name: "Jane Doe",
    email: "jane@example.com",
    phone: "+15551234567",
    condition: "Anxiety",
    conditionName: "Asthma",
    problem: "chest pain since yesterday",
    appointmentId: "665f1c2b9a1e4c0012345678",
    paymentIntentId: "pi_123",
    service_type: "mental", // a medical category is not a flow type
    step_name: "free text with spaces", // not a short code
    reason_code: "card_declined",
  });
  assert.deepEqual(out, { reason_code: "card_declined" });
});

test("ignores events that are not on the list and never throws", () => {
  withWindow((w) => {
    track("page_view", { step_name: "x" });
    assert.equal(w.dataLayer, undefined);
    w.dataLayer = { push() { throw new Error("boom"); } };
    assert.doesNotThrow(() => track("login", { method: "email" }));
  });
  assert.doesNotThrow(() => track("login", { method: "email" })); // no window (prerender / node)
});

test("value must be a finite, non-negative number; currency a 3-letter code", () => {
  assert.deepEqual(sanitizeParams({ value: "39.5", currency: "inr" }), { value: 39.5, currency: "INR" });
  assert.deepEqual(sanitizeParams({ value: -1, currency: "dollars" }), {});
  assert.deepEqual(sanitizeParams({ value: NaN }), {});
});

test("service_type is the coarse flow type only", () => {
  assert.equal(bookingServiceType({ isServiceBooking: true }), "service");
  assert.equal(bookingServiceType({ isPcpBooking: true }), "pcp");
  assert.equal(bookingServiceType({ catId: "mental", condName: "Anxiety" }), "consultation");
  assert.equal(bookingServiceType(undefined), "consultation");
});

test("the event list is exactly the agreed eight", () => {
  assert.deepEqual([...ANALYTICS_EVENTS].sort(), [
    "booking_complete", "booking_start", "booking_step", "login",
    "payment_failed", "payment_start", "payment_success", "sign_up",
  ]);
});
