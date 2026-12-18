import test from "node:test";
import { readFileSync } from "node:fs";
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

test("every return path the app already sends to a login page is kept", () => {
  const existing = [
    "/book-appointment", // Find a doctor, doctor profile, booking page
    "/appointment-booking/category-confirm", // category booking
    "/user/profile-settings", // account deletion policy
    "/appointment-booking/general-physician?x=1&y=%20z", // booking form: current pathname
    "/user/appointments?tab=upcoming", // session expired: pathname + search
    "/doctor-dashboard/appointments/64f000000000000000000000/prescription",
  ];
  for (const path of existing) assert.equal(safeInternalPath(path), path);
});

test("patient, doctor and admin sign-in all check the return path", () => {
  for (const file of ["../pages/Login.jsx", "../pages/doctors/DoctorLogin.jsx", "../pages/admin/AdminAuth.jsx"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.match(source, /safeInternalPath\(location\.state\?\.from\)/, file);
    assert.doesNotMatch(source, /=\s*location\.state\?\.from/, file);
  }
});

test("admin return paths from session expiry are kept", () => {
  for (const path of ["/admin-dashboard/appointments?tab=today", "/superadmin-dashboard"]) {
    assert.equal(safeInternalPath(path), path);
  }
});
