import { test } from "node:test";
import assert from "node:assert/strict";
import { FALLBACK_ZONES, filterZones, offsetMinutes, offsetText, zoneOf, zoneOptions, zoneWithAbbreviation } from "./timezones.js";

const winter = new Date("2026-01-15T12:00:00Z");
const summer = new Date("2026-07-15T12:00:00Z");

test("offsets follow daylight saving and format as UTC+hh:mm", () => {
  assert.equal(offsetMinutes("Asia/Kolkata", winter), 330);
  assert.equal(offsetMinutes("America/New_York", winter), -300);
  assert.equal(offsetMinutes("America/New_York", summer), -240);
  assert.equal(offsetMinutes("Mars/Base", winter), null);
  assert.equal(offsetText(330), "UTC+05:30");
  assert.equal(offsetText(-300), "UTC-05:00");
  assert.equal(offsetText(0), "UTC+00:00");
});

test("the list has every zone once, labelled with its offset and sorted by offset then name", () => {
  const options = zoneOptions({ now: winter });
  assert.ok(options.length > 300);
  const kolkata = options.find((o) => o.value === "Asia/Kolkata");
  assert.equal(kolkata.label, "(UTC+05:30) Asia/Kolkata");
  assert.equal(options.find((o) => o.value === "America/New_York").label, "(UTC-05:00) America/New_York");
  assert.ok(!options.some((o) => o.value === "Asia/Calcutta"), "older names are replaced by the current ones");
  assert.ok(!options.some((o) => o.value.startsWith("Etc/")));
  assert.equal(new Set(options.map((o) => o.value)).size, options.length);
  for (let i = 1; i < options.length; i += 1) {
    const a = options[i - 1];
    const b = options[i];
    assert.ok(a.minutes < b.minutes || (a.minutes === b.minutes && a.value.localeCompare(b.value) <= 0));
  }
});

test("a browser that cannot list zones gets the fixed list", () => {
  const options = zoneOptions({ zones: [], now: winter });
  assert.equal(options.length, FALLBACK_ZONES.length);
  assert.ok(options.some((o) => o.value === "Asia/Kolkata"));
});

test("search ignores case and finds zones by city, country and abbreviation", () => {
  const options = zoneOptions({ now: winter });
  const found = (q) => filterZones(options, q).map((o) => o.value);
  assert.ok(found("kolkata").includes("Asia/Kolkata"));
  assert.ok(found("INDIA").includes("Asia/Kolkata"));
  assert.ok(found("new york").includes("America/New_York"));
  assert.ok(found("ist").includes("Asia/Kolkata"));
  assert.deepEqual(found("zzzzz"), []);
  assert.equal(filterZones(options, "  ").length, options.length);
});

test("a stored label keeps its zone; the admin style shows the abbreviation", () => {
  assert.equal(zoneOf("Asia/Kolkata (IST)"), "Asia/Kolkata");
  assert.equal(zoneOf("Asia/Kolkata"), "Asia/Kolkata");
  assert.equal(zoneOf(""), "");
  assert.equal(zoneWithAbbreviation("Asia/Kolkata"), "Asia/Kolkata (IST)");
  assert.equal(zoneWithAbbreviation("Asia/Kolkata (IST)"), "Asia/Kolkata (IST)");
  assert.equal(zoneWithAbbreviation(""), "");
  assert.match(zoneWithAbbreviation("Asia/Kathmandu", winter), /^Asia\/Kathmandu \(.+\)$/);
});
