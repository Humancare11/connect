import { test } from "node:test";
import assert from "node:assert/strict";
import { INDIA_VIEW, REMOVED_PIN, hasPin, isPin, locationProblem, mapsLink, parsePlaces, pinPayload, placedPin, searchTerm, searchTooSoon, searchUrl } from "./pinModel.js";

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

test("search term: trimmed, and nothing under 3 letters is searched", () => {
  assert.equal(searchTerm("  Koregaon   Park "), "Koregaon Park");
  assert.equal(searchTerm("ab"), "");
  assert.equal(searchTerm("  a "), "");
  assert.equal(searchTerm(undefined), "");
});

test("search url is Nominatim with the text encoded", () => {
  assert.equal(searchUrl("Shop 4 & Lane"), "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=Shop%204%20%26%20Lane&accept-language=en");
});

test("one search request a second", () => {
  assert.equal(searchTooSoon(5000, NaN), false);
  assert.equal(searchTooSoon(5500, 5000), true);
  assert.equal(searchTooSoon(6000, 5000), false);
});

test("places: parsed, unusable entries dropped, at most five", () => {
  const raw = [{ place_id: 1, display_name: "A, Pune", lat: "18.5", lon: "73.8" }, { place_id: 2, display_name: "", lat: "1", lon: "2" }, { display_name: "B", lat: "x", lon: "2" }, { display_name: "C", lat: "95", lon: "2" }];
  assert.deepEqual(parsePlaces(raw), [{ id: "1", name: "A, Pune", latitude: 18.5, longitude: 73.8 }]);
  assert.deepEqual(parsePlaces({ error: "x" }), []);
  assert.equal(parsePlaces(Array.from({ length: 9 }, (_, i) => ({ place_id: i, display_name: `P${i}`, lat: "1", lon: "2" }))).length, 5);
});

test("location failures: granted-but-refused is a page problem, denied is a browser setting", () => {
  assert.equal(locationProblem({ code: 1, permission: "granted" }), "Location could not be read on this page. Search the address or tap the map to drop the pin.");
  assert.equal(locationProblem({ code: 1, permission: "denied" }), "Location permission is blocked. Allow location for this site in your browser, or tap the map to drop the pin.");
  assert.equal(locationProblem({ code: 1 }), locationProblem({ code: 1, permission: "prompt" }));
  assert.match(locationProblem({ code: 2 }), /not available/);
  assert.match(locationProblem({ code: 3 }), /too long/);
  assert.match(locationProblem({ secure: false }), /https/);
  assert.match(locationProblem({ supported: false }), /cannot read/);
});
