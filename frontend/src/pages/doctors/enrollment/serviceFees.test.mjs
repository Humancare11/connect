import { test } from "node:test";
import assert from "node:assert/strict";
import { isStepComplete, patchData, stepData, stepErrors, submitData, toForm } from "./formModel.js";

const base = () => ({ ...toForm({ country: "IN" }), country: "IN" });

test("saved service fees load into the form; none saved means empty fields, no assumed currency", () => {
  const empty = toForm({});
  assert.deepEqual([empty.houseCallFee, empty.houseCallCurrency, empty.clinicVisitFee, empty.clinicVisitCurrency], ["", "", "", ""]);
  const form = toForm({ consultantFees: 100, feeCurrency: "USD", houseCallFee: 150, houseCallCurrency: "EUR", clinicVisitFee: 0, clinicVisitCurrency: "INR" });
  assert.equal(form.feeAmount, "100");
  assert.equal(form.houseCallFee, "150");
  assert.equal(form.houseCallCurrency, "EUR");
  assert.equal(form.clinicVisitFee, "0");
});

test("stepData sends numbers, clears a blank fee and leaves a blank currency out", () => {
  const data = stepData("availability", { ...base(), houseCallFee: "150.5", houseCallCurrency: "GBP", clinicVisitFee: "", clinicVisitCurrency: "" });
  assert.equal(data.houseCallFee, 150.5);
  assert.equal(data.houseCallCurrency, "GBP");
  assert.equal(data.clinicVisitFee, null);
  assert.equal("clinicVisitCurrency" in data, false);
  assert.equal("houseCallFee" in submitData({ ...base() }), true);
});

test("each service fee needs its own currency, and a wrong fee is reported on its own field", () => {
  const form = { ...base(), houseCallFee: "150" };
  assert.equal(stepErrors("availability", form, {}).houseCallCurrency, "Please select a currency");
  assert.equal(stepErrors("availability", { ...form, houseCallCurrency: "USD" }, {}).houseCallCurrency, undefined);
  assert.equal(stepErrors("availability", { ...base(), clinicVisitFee: "-5", clinicVisitCurrency: "USD" }, {}).clinicVisitFee, "Enter a valid fee");
  assert.equal(stepErrors("availability", { ...base(), houseCallFee: "150", houseCallCurrency: "USD" }, {}).feeCurrency, undefined, "online fee is unaffected");
});

test("autosave: a fee and its currency travel together; clearing the currency is sent as blank", () => {
  const form = { ...base(), houseCallFee: "150", houseCallCurrency: "USD" };
  const { data, keys } = patchData("availability", ["houseCallFee"], form, {});
  assert.deepEqual(data, { houseCallFee: 150, houseCallCurrency: "USD" });
  assert.deepEqual([...keys].sort(), ["houseCallCurrency", "houseCallFee"]);
  const cleared = patchData("availability", ["houseCallFee", "houseCallCurrency"], { ...base(), houseCallFee: "", houseCallCurrency: "" }, {});
  assert.deepEqual(cleared.data, { houseCallFee: null, houseCallCurrency: "" });
});

test("the availability step counts as filled with only a service fee saved", () => {
  assert.equal(isStepComplete("availability", { houseCallFee: 150 }), true);
  assert.equal(isStepComplete("availability", {}), false);
});
