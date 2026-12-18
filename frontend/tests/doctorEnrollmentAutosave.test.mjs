// node --test tests/doctorEnrollmentAutosave.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createAutosave, tokenNeedsRefresh } from "../src/pages/doctors/enrollment/autosave.js";
import { STEP_FORM_KEYS, patchData, readDraft, rejectedKeys, requiredErrors, toForm, writeDraft } from "../src/pages/doctors/enrollment/formModel.js";

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
beforeEach(() => store.clear());

const tick = () => new Promise((resolve) => setImmediate(resolve));

// A queue with hand-driven timers and a server the test answers itself.
function rig({ invalid = () => false, canSave = () => true, rejected } = {}) {
  const timers = new Map();
  let id = 0;
  const calls = [];
  const queue = createAutosave({
    canSave,
    buildPatch: (step, keys) => {
      const good = keys.filter((k) => !invalid(k));
      return { data: Object.fromEntries(good.map((k) => [k, "v"])), keys: good, invalid: keys.filter(invalid) };
    },
    send: (step, data) => new Promise((resolve, reject) => calls.push({ step, keys: Object.keys(data), resolve, reject })),
    rejectedKeys: rejected,
    setTimer: (fn, ms) => { timers.set(++id, { fn, ms }); return id; },
    clearTimer: (timer) => timers.delete(timer),
  });
  const fire = async () => {
    for (const [key, timer] of [...timers]) { timers.delete(key); timer.fn(); }
    await tick();
  };
  const delays = () => [...timers.values()].map((t) => t.ms);
  return { queue, calls, fire, delays };
}
const httpError = (status, data) => Object.assign(new Error("x"), { response: status ? { status, data } : undefined });

test("typing restarts the wait, and one step's fields go in one request", async () => {
  const { queue, calls, fire, delays } = rig();
  queue.touch("firstName", "identity", 1500);
  queue.touch("firstName", "identity", 1500);
  queue.touch("surname", "identity", 1500);
  assert.deepEqual(delays(), [1500, 1500]);
  assert.equal(queue.status(), "unsaved");
  await fire();
  // The first timer to fire sends what is ready; the rest follows.
  calls[0].resolve(true);
  await tick();
  calls[1]?.resolve(true);
  await tick();
  assert.deepEqual(calls.flatMap((c) => c.keys).sort(), ["firstName", "surname"]);
  assert.equal(queue.status(), "saved");
});

test("a leave-to-save field waits for blur", async () => {
  const { queue, calls, fire } = rig();
  queue.touch("accountNumber", "payout", null);
  await fire();
  queue.flush();
  await tick();
  assert.equal(calls.length, 0);
  assert.deepEqual(queue.unsent(), []);
  queue.blur("accountNumber");
  await tick();
  assert.deepEqual(calls[0].keys, ["accountNumber"]);
});

test("one request at a time; an edit made during a save is sent again", async () => {
  const { queue, calls, fire } = rig();
  queue.touch("zip", "identity", 0);
  await fire();
  queue.touch("zip", "identity", 0);
  queue.touch("city", "identity", 0);
  await fire();
  assert.equal(calls.length, 1);
  calls[0].resolve(true);
  await tick();
  assert.deepEqual(calls[1].keys.sort(), ["city", "zip"]);
  assert.equal(queue.status(), "saving");
});

test("network and server errors retry with growing waits", async () => {
  const { queue, calls, fire, delays } = rig();
  queue.touch("zip", "identity", 0);
  await fire();
  for (const [i, wait] of [2000, 4000, 8000].entries()) {
    calls[i].reject(httpError(i ? 503 : 0));
    await tick();
    assert.equal(queue.status(), "error");
    assert.deepEqual(delays(), [wait]);
    await fire();
  }
  calls[3].resolve(true);
  await tick();
  assert.equal(queue.status(), "saved");
});

test("403 is not retried by itself", async () => {
  const { queue, calls, fire, delays } = rig();
  queue.touch("zip", "identity", 0);
  await fire();
  calls[0].reject(httpError(403, {}));
  await tick();
  assert.equal(queue.status(), "error");
  assert.deepEqual(delays(), []);
});

test("a refused field is held and the others are sent again", async () => {
  const { queue, calls, fire } = rig({ rejected: () => ["zip"] });
  queue.touch("zip", "identity", 1500);
  queue.touch("city", "identity", 1500);
  queue.flush();
  await tick();
  calls[0].resolve(true);
  await tick();
  calls[1]?.resolve(true);
  await tick();
  const sentBefore = calls.length;
  queue.touch("zip", "identity", 0);
  queue.touch("state", "identity", 0);
  await fire();
  calls[sentBefore].reject(httpError(400, { errors: { zip: "bad" } }));
  await tick();
  assert.ok(!calls.at(-1).keys.includes("zip"));
  calls.at(-1).resolve(true);
  await tick();
  assert.equal(queue.status(), "held");
  assert.deepEqual(queue.pendingKeys(), ["zip"]);
  assert.deepEqual(queue.unsent(), []);
});

test("an invalid field is not sent and is never shown as saved", async () => {
  let bad = true;
  const { queue, calls, fire } = rig({ invalid: (k) => bad && k === "zip" });
  queue.touch("zip", "identity", 0);
  await fire();
  assert.equal(calls.length, 0);
  assert.equal(queue.status(), "held");
  bad = false;
  queue.blur("zip");
  await tick();
  assert.equal(calls.length, 1);
});

test("an answer the server ignored does not count as saved", async () => {
  const { queue, calls, fire } = rig();
  queue.touch("zip", "identity", 0);
  await fire();
  calls[0].resolve(false);
  await tick();
  assert.equal(queue.status(), "unsaved");
});

test("a button save waits for the autosave in progress and clears what it stored", async () => {
  const { queue, calls, fire } = rig();
  queue.touch("zip", "identity", 0);
  await fire();
  queue.touch("city", "identity", 1500);
  let ran = false;
  const button = queue.run(async () => { ran = true; return "all"; });
  await tick();
  assert.equal(ran, false);
  calls[0].resolve(true);
  await button;
  assert.equal(ran, true);
  assert.deepEqual(queue.pendingKeys(), []);
  assert.equal(calls.length, 1);
});

test("nothing is sent while saving is switched off", async () => {
  const { queue, calls, fire } = rig({ canSave: () => false });
  queue.touch("zip", "identity", 0);
  await fire();
  assert.equal(calls.length, 0);
  assert.deepEqual(queue.pendingKeys(), ["zip"]);
});

test("a token is renewed when unknown or about to end", () => {
  const token = (seconds) => `a.${Buffer.from(JSON.stringify({ exp: 1000 + seconds })).toString("base64url")}.c`;
  assert.equal(tokenNeedsRefresh("", 1_000_000), true);
  assert.equal(tokenNeedsRefresh(token(-5), 1_000_000), true);
  assert.equal(tokenNeedsRefresh(token(30), 1_000_000), true);
  assert.equal(tokenNeedsRefresh(token(600), 1_000_000), false);
});

const form = (changes) => ({ ...toForm(null), ...changes });

test("a patch holds only the changed fields, with linked ones, and sends blanks", () => {
  assert.deepEqual(patchData("identity", ["zip"], form({ zip: "", firstName: "Jane" }), null).data, { zip: "" });
  assert.deepEqual(
    Object.keys(patchData("identity", ["phoneNumber"], form({ countryCode: "+91", phoneNumber: "9876543210" }), null).data).sort(),
    ["countryCode", "phoneNumber"],
  );
  const licence = patchData("licence", ["medicalRegistrationNumber"], form({ medicalRegistrationNumber: "TN-1" }), null);
  assert.deepEqual(licence.data, { medicalRegistrationNumber: "TN-1", medicalLicense: "TN-1" });
});

test("a patch leaves an invalid field out and keeps the good one", () => {
  const patch = patchData("identity", ["firstName", "zip"], form({ firstName: "Jane", zip: "<>" }), null);
  assert.deepEqual(patch.data, { firstName: "Jane" });
  assert.deepEqual(patch.invalid, ["zip"]);
  assert.deepEqual(rejectedKeys({ consultantFees: "bad" }, ["feeAmount", "feeInputMode", "availableDaysText"]), ["feeAmount", "feeInputMode"]);
});

test("a blank currency is sent only when the doctor cleared it", () => {
  assert.equal("feeCurrency" in patchData("availability", ["feeAmount"], form({}), null).data, false);
  assert.equal(patchData("availability", ["feeCurrency"], form({}), null).data.feeCurrency, "");
});

test("the draft keeps unsaved fields only, and never payout details", () => {
  const record = { zip: "1", city: "Old" };
  writeDraft("d1", form({ zip: "2", city: "New", accountNumber: "12345678" }), record, ["zip", "city", "accountNumber"]);
  assert.ok(!JSON.stringify([...store]).includes("12345678"));
  assert.deepEqual(readDraft("d1", record), { zip: "2", city: "New" });
  // The server changed one of them since: its value wins.
  assert.deepEqual(readDraft("d1", { zip: "1", city: "Changed elsewhere" }), { zip: "2" });
  writeDraft("d1", form({}), record, []);
  assert.equal(store.size, 0);
});

test("State is asked only where the country has states, and a saved name loads as its code", () => {
  assert.ok(requiredErrors("identity", form({ country: "IN" })).state);
  assert.equal(requiredErrors("identity", form({ country: "GI" })).state, undefined);
  assert.equal(toForm({ country: "IN", state: "Tamil Nadu" }).state, "TN");
  assert.equal(toForm({ country: "IN", state: "TN" }).state, "TN");
  assert.equal(STEP_FORM_KEYS.professional.includes("languagesKnown"), false);
});

test("a draft written before autosave is still read", () => {
  store.set("hc_enroll_draft_v2_d1", JSON.stringify({ base: "2026-01-02", form: { zip: "9", accountNumber: "1" } }));
  assert.deepEqual(readDraft("d1", { updatedAt: "2026-01-01" }), { zip: "9" });
  assert.deepEqual(readDraft("d1", { updatedAt: "2026-01-03" }), {});
});
