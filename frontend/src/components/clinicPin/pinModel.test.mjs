import { test } from "node:test";
import assert from "node:assert/strict";
import { INDIA_VIEW, REMOVED_PIN, hasPin, isPin, locationProblem, mapsLink, pinPayload, placedPin } from "./pinModel.js";

test("a pin is two finite numbers in range", () => {
  for (const [lat, lng] of [[0, 0], [90, 180], [-90, -180], [19.076, 72.8777]]) assert.equal(isPin(lat, lng), true);
  for (const [lat, lng] of [[91, 0], [0, 181], ["19", "72"], [NaN, 0], [0, Infinity], [null, null], [19, undefined]]) assert.equal(isPin(lat, lng), false, `${lat},${lng}`);
  assert.equal(hasPin(undefined), false);
});

test("Open in Google Maps link, only for a real pin", () => {
  assert.equal(mapsLink(19.076, -72.8777), "https://www.google.com/maps/search/?api=1&query=19.076,-72.8777");
  assert.equal(mapsLink(0, 0), "https://www.google.com/maps/search/?api=1&query=0,0");
  assert.equal(mapsLink(null, null), "");
  assert.equal(mapsLink("19", "72"), "");
  assert.equal(mapsLink(100, 0), "");
});

test("payload: a placed pin is sent, a removed one as nulls, an untouched empty one not at all", () => {
  assert.deepEqual(placedPin(19.123456789, 72.987654321), { latitude: 19.1234568, longitude: 72.9876543, pinRemoved: false });
  assert.deepEqual(pinPayload(placedPin(1, 2)), { latitude: 1, longitude: 2 });
  assert.deepEqual(pinPayload({ ...REMOVED_PIN }), { latitude: null, longitude: null });
  assert.deepEqual(pinPayload({ latitude: null, longitude: null, pinRemoved: false }), {});
  assert.deepEqual(pinPayload({}), {});
});

test("a map with no pin opens on all of India", () => {
  assert.deepEqual([...INDIA_VIEW.center], [20.59, 78.96]);
  assert.equal(INDIA_VIEW.zoom, 4);
});

test("every location failure has a plain message; none mentions a search box", () => {
  for (const problem of [{ secure: false }, { supported: false }, { code: 1 }, { code: 2 }, { code: 3 }, {}]) {
    assert.match(locationProblem(problem), /tap the map/);
    assert.doesNotMatch(locationProblem(problem), /Search/);
  }
  assert.match(locationProblem({ code: 1 }), /permission/i);
  assert.match(locationProblem({ code: 3 }), /too long/);
  assert.match(locationProblem({ code: 2 }), /not available/);
  assert.match(locationProblem({ secure: false }), /https/);
});
