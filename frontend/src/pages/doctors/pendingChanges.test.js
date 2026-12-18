import test from "node:test";
import assert from "node:assert/strict";
import { feeText, pendingFee, rejectedFeeText, withPendingChanges } from "./pendingChanges.js";

const live = { consultantFees: 50, feeCurrency: "USD", city: "Chennai" };
const waiting = (changes) => ({ ...live, pendingRequestType: "profile_update", profileUpdateRequestStatus: "pending", pendingProfileChanges: changes });

test("the live fee is shown; a waiting one is marked, and the form starts from it", () => {
  const e = waiting([{ field: "consultantFees", previousValue: 50, newValue: 80 }, { field: "city", previousValue: "Chennai", newValue: "Pune" }]);
  assert.equal(feeText(e), "USD 50");
  assert.equal(pendingFee(e), "USD 80");
  assert.deepEqual([withPendingChanges(e).consultantFees, withPendingChanges(e).city], [80, "Pune"]);
  assert.equal(e.consultantFees, 50, "the live record is not changed");
});

test("nothing waiting, or only another field waiting: no marker", () => {
  assert.equal(pendingFee(live), "");
  assert.equal(pendingFee(waiting([{ field: "city", newValue: "Pune" }])), "");
  assert.equal(pendingFee(waiting([{ field: "consultantFees", newValue: 80 }]).pendingProfileChanges ? { ...waiting([{ field: "consultantFees", newValue: 80 }]), profileUpdateRequestStatus: "rejected" } : {}), "");
  assert.deepEqual(withPendingChanges({}), {});
});

test("a refused fee is explained with the current one", () => {
  assert.equal(rejectedFeeText({ ...live, rejectedFee: { amount: 80, currency: "USD" } }),
    "Your new consultation fee (USD 80) was not approved. Your current fee is still USD 50.");
  assert.equal(rejectedFeeText(live), "");
});
