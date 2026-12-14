import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_STATES, NO_NOTIFICATIONS, bellBadge, isNewVisitor } from "./emptyStates.js";

test("the bell shows no badge at 0 and caps at 9+", () => {
  assert.equal(bellBadge(0), "");
  assert.equal(bellBadge(undefined), "");
  assert.equal(bellBadge(-2), "");
  assert.equal(bellBadge(3), "3");
  assert.equal(bellBadge(10), "9+");
  assert.match(NO_NOTIFICATIONS, /^No notifications yet/);
});

test("a new visitor is only known once the visits have loaded, without an error", () => {
  assert.equal(isNewVisitor({ items: [], loading: false, error: "" }), true);
  assert.equal(isNewVisitor({ items: [], loading: true, error: "" }), false);
  assert.equal(isNewVisitor({ items: [], loading: false, error: "Could not load" }), false);
  assert.equal(isNewVisitor({ items: [{ id: "1" }], loading: false, error: "" }), false);
});

test("every empty state has an icon, a title and a text; only Visits has a button", () => {
  for (const [key, s] of Object.entries(EMPTY_STATES)) {
    assert.ok(s.icon && s.title && s.text, key);
  }
  assert.deepEqual(Object.keys(EMPTY_STATES).filter((k) => EMPTY_STATES[k].button), ["visits"]);
  assert.equal(EMPTY_STATES.visits.button.label, "Start a virtual visit");
});
