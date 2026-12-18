import { test } from "node:test";
import assert from "node:assert/strict";
import {
  statusLabel, visitLabel, isAuthUrl, filtersFromSearch, searchFromFilters, requestParams, hasFilters, dateProblem,
  formatWhen, formatPreferred, newPasswordProblem, looksLikeEmail, errorMessage, EMPTY_FILTERS, PAGE_SIZE,
} from "./companyLogic.js";
import { parseTokenFromHash, takeTokenFromLocation } from "../../utils/whiteLabel/tokenFromHash.js";

test("labels: invoiced shows as Completed (no invoices here); unknown values are safe", () => {
  assert.equal(statusLabel("invoiced"), "Completed");
  assert.equal(statusLabel("in-progress"), "In progress");
  assert.equal(statusLabel("<script>"), "Unknown");
  assert.equal(visitLabel("house-call"), "House call");
  assert.equal(visitLabel(undefined), "Visit");
});

test("auth calls are not refreshed and retried", () => {
  for (const p of ["/auth/login", "/auth/refresh", "/auth/logout", "/auth/set-password", "/auth/forgot"]) assert.equal(isAuthUrl(`/v1${p}`), true, p);
  assert.equal(isAuthUrl("/auth/login"), false); // the client's base URL carries /v1 on real calls
  assert.equal(isAuthUrl("/cases"), false);
  assert.equal(isAuthUrl("/auth/me"), false);
});

test("filters from the address are checked; bad values are dropped", () => {
  const f = filtersFromSearch("?status=completed&visitType=video&from=2026-01-02&to=bad&q=%20abc%20&page=3");
  assert.deepEqual(f, { status: "completed", visitType: "video", from: "2026-01-02", to: "", q: "abc", page: 3 });
  assert.deepEqual(filtersFromSearch("?status=hacked&visitType=x&page=0"), EMPTY_FILTERS);
  assert.equal(filtersFromSearch("?page=1001").page, 1);
  assert.equal(filtersFromSearch(`?q=${"a".repeat(100)}`).q.length, 60);
});

test("filters to the address and to the request", () => {
  assert.equal(searchFromFilters(EMPTY_FILTERS), "");
  assert.equal(searchFromFilters({ ...EMPTY_FILTERS, status: "assigned", page: 2 }), "?status=assigned&page=2");
  assert.deepEqual(requestParams({ ...EMPTY_FILTERS, q: "x", page: 2 }), { q: "x", page: "2", limit: PAGE_SIZE });
  assert.equal(hasFilters(EMPTY_FILTERS), false);
  assert.equal(hasFilters({ ...EMPTY_FILTERS, q: "x" }), true);
  assert.match(dateProblem({ from: "2026-02-02", to: "2026-02-01" }), /after/);
  assert.equal(dateProblem({ from: "2026-02-01", to: "" }), "");
});

test("dates", () => {
  assert.equal(formatWhen(""), "");
  assert.equal(formatWhen("nope"), "");
  assert.match(formatWhen("2026-12-12T10:05:00Z", false), /2026/);
  assert.equal(formatPreferred("2026-12-20", "10:00", true), "As soon as possible");
  assert.match(formatPreferred("2026-12-20", "10:00", false), /10:00/);
});

test("new password form", () => {
  assert.match(newPasswordProblem("short", "short"), /8/);
  assert.match(newPasswordProblem("longenough1", "different1"), /match/);
  assert.equal(newPasswordProblem("longenough1", "longenough1"), "");
  assert.equal(looksLikeEmail("a@b.co"), true);
  assert.equal(looksLikeEmail("a@b"), false);
});

test("error messages never show server internals", () => {
  assert.match(errorMessage({}), /connection/);
  assert.match(errorMessage({ response: { status: 500, data: { message: "stack trace" } } }), /try again/);
  assert.equal(errorMessage({ response: { status: 400, data: { message: "Use a longer password." } } }), "Use a longer password.");
  assert.match(errorMessage({ response: { status: 429, data: {} } }), /wait/);
});

test("the one-time token is read from the fragment and removed from the address at once", () => {
  assert.equal(parseTokenFromHash("#token=abc_DEF-1"), "abc_DEF-1");
  const calls = [];
  const token = takeTokenFromLocation({ hash: "#token=secret", pathname: "/white-label-company/set-password", search: "" }, { state: null, replaceState: (...a) => calls.push(a) });
  assert.equal(token, "secret");
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2], "/white-label-company/set-password"); // no fragment left
});
