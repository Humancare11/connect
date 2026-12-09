import { test } from "node:test";
import assert from "node:assert/strict";
import { patchData, stepErrors, submitData, toForm } from "./formModel.js";

const base = () => ({ ...toForm({ country: "IN" }), country: "IN" });

test("currency is required once a fee is entered, and never filled in as USD", () => {
  const form = { ...base(), feeAmount: "500" };
  assert.equal(form.feeCurrency, "", "no silent USD");
  assert.equal(stepErrors("availability", form, {}).feeCurrency, "Please select a currency");
  assert.equal(stepErrors("availability", { ...form, feeCurrency: "INR" }, {}).feeCurrency, undefined);
  assert.equal(stepErrors("availability", { ...base(), feeAmount: "" }, {}).feeCurrency, undefined);
});

test("autosave holds a fee back until its currency is chosen", () => {
  const form = { ...base(), feeAmount: "500" };
  const held = patchData("availability", ["feeAmount"], form, {});
  assert.deepEqual(held.keys, []);
  assert.ok(held.invalid.includes("feeAmount"));
  const sent = patchData("availability", ["feeAmount"], { ...form, feeCurrency: "INR" }, {});
  assert.equal(sent.data.consultantFees, 500);
  assert.equal(sent.data.feeCurrency, "INR");
});

test("payout: no errors untouched or with only the own country; all four once started", () => {
  assert.deepEqual(stepErrors("payout", base(), {}), {});
  assert.deepEqual(stepErrors("payout", { ...base(), payoutCountry: "IN" }, {}), {});
  const started = stepErrors("payout", { ...base(), payoutCountry: "IN", accountHolderName: "Jane" }, {});
  assert.deepEqual(Object.keys(started).sort(), ["accountNumber", "bankName"]);
  assert.equal(started.bankName, "Bank / payment method is required");
  assert.deepEqual(Object.keys(stepErrors("payout", { ...base(), payoutCountry: "GB" }, {})).sort(), ["accountHolderName", "accountNumber", "bankName"]);
});

test("the default 15-minute duration goes out with the submit", () => {
  assert.equal(base().consultationDuration, "15");
  assert.equal(submitData(base()).consultationDuration, 15);
  assert.equal(toForm({ consultationDuration: 30 }).consultationDuration, "30");
});
