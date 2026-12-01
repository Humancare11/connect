// The widget must not build "//api/livechat/..." URLs when VITE_API_URL ends in a slash (production does).
// Run: node --test tests/  (from frontend/).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { apiBaseOf } from "../src/features/livechat/apiBase.js";

const LC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "features", "livechat");
const read = (name) => fs.readFileSync(path.join(LC, name), "utf8");

test("apiBaseOf removes trailing slashes and tolerates empty values", () => {
  assert.equal(apiBaseOf("https://humancareconnect.co/"), "https://humancareconnect.co");
  assert.equal(apiBaseOf("https://humancareconnect.co//"), "https://humancareconnect.co");
  assert.equal(apiBaseOf("https://humancareconnect.co"), "https://humancareconnect.co");
  assert.equal(apiBaseOf(""), "");
  assert.equal(apiBaseOf(undefined), "");
});

test("the production build calls the API on the page's own domain", () => {
  const env = fs.readFileSync(path.resolve(LC, "..", "..", "..", ".env.production"), "utf8");
  const value = (name) => new RegExp(`^${name}=(.*)$`, "m").exec(env)?.[1]?.trim();
  // A full address here would make the login cookie third-party on the other domain.
  assert.equal(value("VITE_API_URL"), "");
  assert.equal(value("VITE_SOCKET_URL"), "");
  // The build-time data fetch still needs a full address.
  assert.equal(value("PRERENDER_API_URL"), "https://humancareconnect.co");
  assert.equal(`${apiBaseOf(value("VITE_API_URL"))}/api/livechat/config`, "/api/livechat/config");
});

test("the widget loader and the chat hook both use apiBaseOf for VITE_API_URL", () => {
  for (const file of ["LiveChatWidgetLoader.jsx", "useLiveChat.js"]) {
    const src = read(file);
    assert.match(src, /apiBaseOf\(import\.meta\.env\.VITE_API_URL\)/, file);
    assert.doesNotMatch(src, /VITE_API_URL \|\| ""/, file);
  }
});

test("the guest video call's leave beacon also strips the trailing slash", () => {
  const src = fs.readFileSync(path.resolve(LC, "..", "..", "pages", "DirectVideoCall.jsx"), "utf8");
  assert.ok(src.includes("apiBaseOf(import.meta.env.VITE_API_URL)"));
  assert.ok(!src.includes('VITE_API_URL || ""'));
});
