import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTokenFromHash, takeTokenFromLocation } from "./tokenFromHash.js";
import { saveRefreshToken, readRefreshToken, clearSession } from "./sessionStore.js";
import { detectHost, postToHost, parseHostToken, parentOrigin, listenForHostToken, BRIDGE_SOURCE } from "./hostBridge.js";
import { ERROR_SCREENS, errorCodeFromResponse, screenFor } from "./errorScreens.js";

test("token from hash: plain, mixed with other params, encoded, missing", () => {
  assert.equal(parseTokenFromHash("#token=abc.def.ghi"), "abc.def.ghi");
  assert.equal(parseTokenFromHash("#a=1&token=xyz&b=2"), "xyz");
  assert.equal(parseTokenFromHash("#token=a%2Bb"), "a+b");
  assert.equal(parseTokenFromHash("#other=1"), "");
  assert.equal(parseTokenFromHash(""), "");
  assert.equal(parseTokenFromHash(undefined), "");
});

test("taking the token removes the hash from the address, keeping path and query", () => {
  const calls = [];
  const token = takeTokenFromLocation(
    { hash: "#token=T1", pathname: "/white-label/acko", search: "?x=1" },
    { state: { k: 1 }, replaceState: (...a) => calls.push(a) }
  );
  assert.equal(token, "T1");
  assert.deepEqual(calls, [[{ k: 1 }, "", "/white-label/acko?x=1"]]);
});

test("no hash: nothing is rewritten", () => {
  const calls = [];
  assert.equal(takeTokenFromLocation({ hash: "", pathname: "/a", search: "" }, { state: null, replaceState: (...a) => calls.push(a) }), "");
  assert.equal(calls.length, 0);
});

test("a history that throws does not lose the token", () => {
  assert.equal(takeTokenFromLocation({ hash: "#token=T", pathname: "/a", search: "" }, { state: null, replaceState: () => { throw new Error("sandbox"); } }), "T");
});

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m };
}

test("session store: per partner, refresh token only, clearable", () => {
  const s = fakeStorage();
  saveRefreshToken("Acko", "R1", s);
  saveRefreshToken("other", "R2", s);
  assert.equal(readRefreshToken("acko", s), "R1");
  assert.equal(readRefreshToken("other", s), "R2");
  assert.ok(![...s.m.values()].some((v) => v.includes("accessToken")));
  clearSession("acko", s);
  assert.equal(readRefreshToken("acko", s), "");
  assert.equal(readRefreshToken("other", s), "R2");
});

test("session store survives blocked or corrupt storage", () => {
  const blocked = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); }, removeItem: () => { throw new Error("denied"); } };
  assert.doesNotThrow(() => saveRefreshToken("a", "R", blocked));
  assert.equal(readRefreshToken("a", blocked), "");
  assert.doesNotThrow(() => clearSession("a", blocked));
  const corrupt = fakeStorage();
  corrupt.setItem("hc.wl.session.a", "{not json");
  assert.equal(readRefreshToken("a", corrupt), "");
  assert.equal(readRefreshToken("a", null), "");
});

test("host detection order and no host", () => {
  assert.equal(detectHost({ ReactNativeWebView: { postMessage() {} } }), "react-native");
  assert.equal(detectHost({ HumancareWhiteLabel: { postMessage() {} } }), "flutter");
  assert.equal(detectHost({ webkit: { messageHandlers: { humancareWhiteLabel: {} } } }), "ios");
  const win = {};
  win.parent = {};
  assert.equal(detectHost(win), "iframe");
  const top = {};
  top.parent = top;
  assert.equal(detectHost(top), "none");
});

test("messages go to the right host as the right shape", () => {
  const rn = [];
  assert.equal(postToHost("ready", {}, { ReactNativeWebView: { postMessage: (s) => rn.push(s) } }), true);
  const msg = JSON.parse(rn[0]);
  assert.equal(msg.source, BRIDGE_SOURCE);
  assert.equal(msg.type, "ready");
  assert.equal(msg.version, 1);

  const fl = [];
  postToHost("auth", { status: "ok" }, { HumancareWhiteLabel: { postMessage: (s) => fl.push(s) } });
  assert.deepEqual(JSON.parse(fl[0]).status, "ok");

  const ios = [];
  postToHost("close", {}, { webkit: { messageHandlers: { humancareWhiteLabel: { postMessage: (o) => ios.push(o) } } } });
  assert.equal(typeof ios[0], "object");
  assert.equal(ios[0].type, "close");
});

test("iframe: posts to the parent's origin, never to *, and nothing when the origin is unknown", () => {
  const sent = [];
  const parent = { postMessage: (m, o) => sent.push([m, o]) };
  const win = { parent, location: { ancestorOrigins: ["https://www.partner.example"] } };
  assert.equal(postToHost("ready", {}, win, { referrer: "" }), true);
  assert.equal(sent[0][1], "https://www.partner.example");
  const viaReferrer = { parent, location: {} };
  postToHost("ready", {}, viaReferrer, { referrer: "https://site.example/page?x=1" });
  assert.equal(sent[1][1], "https://site.example");
  assert.equal(postToHost("ready", {}, { parent, location: {} }, { referrer: "" }), false);
  assert.ok(sent.every(([, o]) => o !== "*"));
});

test("unknown message types and a throwing host are harmless", () => {
  assert.equal(postToHost("steal_data", {}, { ReactNativeWebView: { postMessage() { throw new Error("x"); } } }), false);
  assert.equal(postToHost("ready", {}, { ReactNativeWebView: { postMessage() { throw new Error("x"); } } }), false);
  assert.equal(postToHost("ready", {}, {}), false);
});

test("host token parsing accepts the documented shape only", () => {
  const ok = { source: BRIDGE_SOURCE, type: "token", token: "T" };
  assert.equal(parseHostToken(ok), "T");
  assert.equal(parseHostToken(JSON.stringify(ok)), "T");
  for (const bad of [null, "x", "{bad", { type: "token", token: "T" }, { ...ok, type: "other" }, { ...ok, token: "" }, { ...ok, token: 5 }, { ...ok, token: "x".repeat(9000) }]) {
    assert.equal(parseHostToken(bad), "", JSON.stringify(bad)?.slice(0, 40));
  }
});

test("parentOrigin prefers ancestorOrigins, then the referrer", () => {
  assert.equal(parentOrigin({ location: { ancestorOrigins: ["https://a.example"] } }, { referrer: "https://b.example/x" }), "https://a.example");
  assert.equal(parentOrigin({ location: {} }, { referrer: "https://b.example/x" }), "https://b.example");
  assert.equal(parentOrigin({ location: {} }, { referrer: "not a url" }), "");
});

test("host token listener: native entry point works; iframe messages must come from the parent at its origin", () => {
  const handlers = {};
  const parent = {};
  const win = { parent, location: { ancestorOrigins: ["https://p.example"] }, addEventListener: (t, f) => { handlers[t] = f; }, removeEventListener: () => { delete handlers.message; } };
  const got = [];
  const stop = listenForHostToken((t) => got.push(t), win, { referrer: "" });
  const data = { source: BRIDGE_SOURCE, type: "token", token: "T1" };
  handlers.message({ data, source: parent, origin: "https://p.example" });
  handlers.message({ data, source: {}, origin: "https://p.example" });
  handlers.message({ data, source: parent, origin: "https://evil.example" });
  assert.deepEqual(got, ["T1"]);
  win.HumancareWhiteLabelHost.setToken("T2");
  win.HumancareWhiteLabelHost.setToken("");
  assert.deepEqual(got, ["T1", "T2"]);
  stop();
  assert.equal(win.HumancareWhiteLabelHost, undefined);
});

test("every error code the backend can send has a screen with a title and body", () => {
  for (const code of ["token_missing", "token_invalid", "token_expired", "token_reused", "policy_inactive", "policy_unverified", "partner_disabled", "partner_not_live", "account_disabled"]) {
    assert.ok(ERROR_SCREENS[code]?.title && ERROR_SCREENS[code]?.body && ERROR_SCREENS[code]?.reason, code);
  }
  assert.equal(screenFor("nonsense"), ERROR_SCREENS.unknown);
});

test("error mapping from responses", () => {
  assert.equal(errorCodeFromResponse({ response: { status: 401, data: { code: "token_expired" } } }), "token_expired");
  assert.equal(errorCodeFromResponse({ response: { status: 401, data: { code: "refresh_invalid" } } }), "session_ended");
  assert.equal(errorCodeFromResponse({ response: { status: 429, data: {} } }), "rate_limited");
  assert.equal(errorCodeFromResponse({}), "network");
  assert.equal(errorCodeFromResponse({ response: { status: 500, data: {} } }), "unknown");
  assert.equal(ERROR_SCREENS.policy_unverified.retry, true);
  assert.equal(ERROR_SCREENS.token_expired.retry, undefined);
});

import { to12Hour, formatWhen } from "./appointmentTime.js";
import test2 from "node:test";
import assert2 from "node:assert/strict";

test2("to12Hour converts 24-hour times", () => {
  assert2.equal(to12Hour("10:30"), "10:30 AM");
  assert2.equal(to12Hour("00:05"), "12:05 AM");
  assert2.equal(to12Hour("12:00"), "12:00 PM");
  assert2.equal(to12Hour("14:05"), "2:05 PM");
  assert2.equal(to12Hour("soon"), "soon");
});

test2("formatWhen uses the patient's timezone", () => {
  const at = "2026-12-12T05:00:00.000Z";
  assert2.deepEqual(formatWhen({ startsAt: at, timezone: "Asia/Kolkata" }), { date: "12 Dec 2026", time: "10:30 AM" });
  assert2.equal(formatWhen({ startsAt: at, timezone: "Asia/Dubai" }).time, "9:00 AM");
  assert2.equal(formatWhen({ startsAt: at, timezone: "Not/AZone" }).time.endsWith("M"), true);
  assert2.deepEqual(formatWhen({ date: "12 Dec", time: "14:05" }), { date: "12 Dec", time: "2:05 PM" });
});
