import { test } from "node:test";
import assert from "node:assert/strict";
import { toForm, toPayload, toggleInList, firstProblem } from "./whiteLabelForm.js";

const server = {
  enabled: true, status: "test", theme: { primary: "#0A7D5A", primaryDark: "#064A36", primarySoft: "#E3F4EE", logoKey: "logos/a.png" },
  allowedOrigins: ["https://a.example.com", "https://b.example.com"],
  services: ["video"], specialties: ["Dermatology"], sharedDocuments: ["prescription"],
  eligibility: { mode: "verifyUrl", verifyUrl: "https://p.example.com/v" },
  booking: { windowStart: "09:00", windowEnd: "20:00", slotMinutes: 20, maxPerSlot: 4 },
  notifications: { patientEmail: true, patientPush: false },
  priceDisplay: { amount: 799, currency: "inr" }, invoice: { billToName: "Acme", address: "1 Road", taxId: "T1", paymentTerms: "Net 30" },
};

test("settings survive a round trip through the form", () => {
  const payload = toPayload(toForm(server));
  assert.deepEqual(payload.allowedOrigins, server.allowedOrigins);
  assert.deepEqual(payload.booking, server.booking);
  assert.deepEqual(payload.priceDisplay, server.priceDisplay);
  assert.equal(payload.theme.primary, "#0A7D5A");
  assert.equal(payload.theme.primaryDark, "#064A36");
  assert.equal(payload.theme.primarySoft, "#E3F4EE");
  assert.equal(payload.eligibility.mode, "verifyUrl");
});

test("an empty server object gives a safe, valid form", () => {
  const form = toForm(undefined);
  assert.equal(form.status, "draft");
  assert.equal(form.priceAmount, "");
  assert.equal(toPayload(form).priceDisplay.amount, null);
});

test("origins can be typed one per line or comma separated, blanks dropped", () => {
  const form = { ...toForm(server), allowedOrigins: "https://a.example.com,\n\n https://b.example.com " };
  assert.deepEqual(toPayload(form).allowedOrigins, ["https://a.example.com", "https://b.example.com"]);
});

test("toggleInList adds and removes without mutating", () => {
  const list = ["a"];
  assert.deepEqual(toggleInList(list, "b"), ["a", "b"]);
  assert.deepEqual(toggleInList(list, "a"), []);
  assert.deepEqual(list, ["a"]);
});

test("firstProblem names the first thing wrong", () => {
  const ok = toForm(server);
  assert.equal(firstProblem(ok), "");
  assert.match(firstProblem({ ...ok, services: [] }), /service/);
  assert.match(firstProblem({ ...ok, specialties: [] }), /specialty/);
  assert.match(firstProblem({ ...ok, primary: "blue" }), /colour/);
  assert.match(firstProblem({ ...ok, primaryDark: "#123" }), /Dark colour/);
  assert.match(firstProblem({ ...ok, primarySoft: "" }), /Soft colour/);
  assert.deepEqual([toForm(undefined).primary, toForm(undefined).primaryDark, toForm(undefined).primarySoft], ["#12467A", "#0A2A4D", "#E8F0FA"]);
  assert.match(firstProblem({ ...ok, windowStart: "22:00", windowEnd: "08:00" }), /window/);
  assert.match(firstProblem({ ...ok, verifyUrl: "http://x" }), /https/);
  assert.match(firstProblem({ ...ok, priceAmount: "abc" }), /Price/);
});
