import test from "node:test";
import assert from "node:assert/strict";
import { callPath, safeInternalPath, signInFor } from "./callReturn.js";

test("paths on this site are kept", () => {
  for (const path of ["/video-call/abc?role=user", "/book-appointment", "/user/profile-settings"]) {
    assert.equal(safeInternalPath(path), path);
  }
});

test("nothing that could leave the site is kept", () => {
  const hostile = [
    "https://evil.example/video-call/1",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "evil.example",
    "",
    undefined,
    { pathname: "/x" },
  ];
  for (const value of hostile) assert.equal(safeInternalPath(value), "", JSON.stringify(value));
});

test("each role signs in on its own page and returns to the call", () => {
  assert.deepEqual(signInFor("abc123", "doctor"), { to: "/doctor-login", state: { from: "/video-call/abc123?role=doctor" } });
  assert.deepEqual(signInFor("abc123", "user"), { to: "/login", state: { from: "/video-call/abc123?role=user" } });
  assert.equal(callPath("a/b", "anything"), "/video-call/a%2Fb?role=user");
});
