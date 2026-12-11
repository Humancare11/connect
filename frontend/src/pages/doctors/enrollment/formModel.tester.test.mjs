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
  assert.deepEqual(Object.keys(started).sort(), ["accountNumber", "payoutMethod"]);
  assert.equal(started.payoutMethod, "Please choose a payment method");
  assert.deepEqual(Object.keys(stepErrors("payout", { ...base(), payoutCountry: "GB" }, {})).sort(), ["accountHolderName", "accountNumber", "payoutMethod"]);
  // An older record's free-text bank / method stands in for the method.
  assert.deepEqual(stepErrors("payout", toForm({ country: "IN", payoutCountry: "IN", accountHolderName: "Jane", bankName: "HDFC Bank", accountNumber: "123456" }), {}), {});
});

test("payout method: loaded and saved with the step; autosave sends it together with the account details", () => {
  assert.equal(toForm({ payoutMethod: "upi" }).payoutMethod, "upi");
  assert.equal(toForm({}).payoutMethod, "");
  const form = { ...base(), payoutMethod: "paypal", accountNumber: "jane@example.com" };
  const sent = patchData("payout", ["payoutMethod"], form, {});
  assert.deepEqual(sent.data, { payoutMethod: "paypal", accountNumber: "jane@example.com" });
  // Details that do not fit the new method hold both back, with the error on the details.
  const held = patchData("payout", ["payoutMethod"], { ...form, accountNumber: "12345678" }, {});
  assert.deepEqual(held.keys, []);
  assert.equal(stepErrors("payout", { ...form, accountNumber: "12345678" }, {}).accountNumber, "Enter the email address of your PayPal account");
});

test("availability: the pickers' text is saved; an unreadable old text is kept as it was", () => {
  const record = { availableDaysText: "mornings except Sunday", availableHoursText: "9am-5pm" };
  const form = { ...toForm(record) };
  assert.equal(form.availableDaysText, "mornings except Sunday");
  assert.deepEqual(stepErrors("availability", form, record), {});
  assert.deepEqual(stepErrors("availability", { ...form, availableDaysText: "Mon, Tue" }, record), {});
  assert.ok(stepErrors("availability", { ...form, availableDaysText: "Mon-Fri" }, record).availableDaysText);
});

test("the default 15-minute duration goes out with the submit", () => {
  assert.equal(base().consultationDuration, "15");
  assert.equal(submitData(base()).consultationDuration, 15);
  assert.equal(toForm({ consultationDuration: 30 }).consultationDuration, "30");
});
