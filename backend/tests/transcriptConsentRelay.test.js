const test = require("node:test");
const assert = require("node:assert/strict");
const { parseConsent, createCaptionHandlers } = require("../utils/speech/captionRelay");

test("tr-consent: only yes, no or pending for an appointment is accepted", () => {
  for (const answer of ["yes", "no", "pending"]) assert.deepEqual(parseConsent({ appointmentId: "a1", answer }), { ok: true, appointmentId: "a1", answer });
  for (const bad of [{ appointmentId: "a1", answer: "YES" }, { appointmentId: "a1", answer: true }, { appointmentId: "a1" }, { answer: "yes" }, { appointmentId: "", answer: "yes" }, null, "yes", []]) {
    assert.equal(parseConsent(bad).ok, false, JSON.stringify(bad));
  }
});

function handlers(over = {}) {
  const out = [];
  const h = createCaptionHandlers({
    isEnabled: () => true, isInRoom: () => true, getSenderRole: () => "doctor", allowLang: () => true, allowCaption: () => true,
    relay: (socket, appointmentId, event, payload) => out.push(["relay", event, payload]), reject: (socket, event, code) => out.push(["reject", event, code]), ...over,
  });
  return { h, out };
}

test("tr-consent is relayed to the other person with the sender's role from the login, not from the payload", () => {
  const { h, out } = handlers();
  h.onConsent({ id: "s" }, { appointmentId: "a1", answer: "yes", from: "patient" });
  assert.deepEqual(out, [["relay", "tr-consent", { appointmentId: "a1", answer: "yes", from: "doctor" }]]);
});

test("tr-consent: ignored when the feature is off; refused when not in the room, not a participant, rate limited or malformed", () => {
  const off = handlers({ isEnabled: () => false });
  off.h.onConsent({ id: "s" }, { appointmentId: "a1", answer: "yes" });
  assert.deepEqual(off.out, []);
  const cases = [
    [{ isInRoom: () => false }, { appointmentId: "a1", answer: "yes" }, "not_in_room"],
    [{ getSenderRole: () => "admin" }, { appointmentId: "a1", answer: "yes" }, "not_allowed"],
    [{ allowStatus: () => false }, { appointmentId: "a1", answer: "yes" }, "rate_limited"],
    [{}, { appointmentId: "a1", answer: "maybe" }, "invalid_payload"],
  ];
  for (const [over, payload, code] of cases) {
    const { h, out } = handlers(over);
    h.onConsent({ id: "s" }, payload);
    assert.deepEqual(out, [["reject", "tr-consent", code]], code);
  }
});
