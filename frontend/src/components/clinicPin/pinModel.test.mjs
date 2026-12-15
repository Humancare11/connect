import { test } from "node:test";
import assert from "node:assert/strict";
import { REMOVED_PIN, hasPin, isPin, locationProblem, mapView, mapsLink, panToShowPin, pinPayload, placedPin, searchText } from "./pinModel.js";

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

test("search text comes from the address fields that are filled", () => {
  assert.equal(searchText(["12 Road ", "Pune", "", undefined, "India"]), "12 Road, Pune, India");
  assert.equal(searchText(["", null]), "");
});

test("the map opens on the pin, else the state, else the country, else the world", () => {
  const state = { latitude: "19.75", longitude: "75.71" };
  const country = { latitude: "20.00", longitude: "77.00" };
  assert.deepEqual(mapView({ latitude: 1, longitude: 2 }, state, country), { center: { lat: 1, lng: 2 }, zoom: 16 });
  assert.deepEqual(mapView({}, state, country), { center: { lat: 19.75, lng: 75.71 }, zoom: 6 });
  assert.deepEqual(mapView({}, { latitude: null }, country), { center: { lat: 20, lng: 77 }, zoom: 4 });
  assert.equal(mapView({}, null, null).zoom, 1);
});

test("a pin near the top edge is panned into view", () => {
  assert.equal(panToShowPin(10), -46);
  assert.equal(panToShowPin(56), 0);
  assert.equal(panToShowPin(150), 0);
  assert.equal(panToShowPin(NaN), 0);
});

test("every location failure has a message that points to Search or the map", () => {
  for (const problem of [{ secure: false }, { supported: false }, { code: 1 }, { code: 2 }, { code: 3 }, {}]) {
    assert.match(locationProblem(problem), /Search or tap the map/);
  }
  assert.match(locationProblem({ code: 1 }), /blocked/);
  assert.match(locationProblem({ secure: false }), /https/);
});
