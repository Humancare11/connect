import { test } from "node:test";
import assert from "node:assert/strict";
import { WHITE_LABEL_EXIT, patientCallExits, whiteLabelBaseFrom } from "./callExit.js";

test("exitMode white-label: leaving the call opens that visit's Visit complete screen", () => {
  const exits = patientCallExits({ exitMode: WHITE_LABEL_EXIT, pathname: "/white-label/acko-test/call/6b1983ca7ecb438330744558" });
  assert.deepEqual(exits, { home: "/white-label/acko-test/complete/6b1983ca7ecb438330744558", records: "/white-label/acko-test/records" });
});

test("exitMode white-label never sends the patient to the normal dashboard", () => {
  for (const pathname of ["/white-label/p/call/1", "/white-label/p/call/1/", "/white-label/p"]) {
    const { home, records } = patientCallExits({ exitMode: "white-label", pathname });
    assert.ok(!home.startsWith("/user/") && !records.startsWith("/user/"), pathname);
    assert.equal(home, pathname.includes("/call/1") ? "/white-label/p/complete/1" : "/white-label/p");
  }
});

test("the normal call keeps its exits", () => {
  assert.deepEqual(patientCallExits({ pathname: "/video-call/123" }), { home: "/user/dashboard", records: "/user/my-records" });
  assert.deepEqual(patientCallExits(), { home: "/user/dashboard", records: "/user/my-records" });
});

test("a white label address is only trusted in white label mode, and only from a white label path", () => {
  // Normal mode ignores a white label address.
  assert.equal(patientCallExits({ pathname: "/white-label/p/call/1" }).home, "/user/dashboard");
  // White label mode on a non white label address falls back to the normal exits rather than a broken path.
  assert.equal(patientCallExits({ exitMode: "white-label", pathname: "/video-call/1" }).home, "/user/dashboard");
});

test("whiteLabelBaseFrom", () => {
  assert.equal(whiteLabelBaseFrom("/white-label/acko-test/appointments"), "/white-label/acko-test");
  assert.equal(whiteLabelBaseFrom("/white-label/acko-test"), "/white-label/acko-test");
  assert.equal(whiteLabelBaseFrom("/video-call/1"), "");
  assert.equal(whiteLabelBaseFrom(undefined), "");
});
