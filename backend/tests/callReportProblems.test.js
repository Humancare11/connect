const test = require("node:test");
const assert = require("node:assert/strict");
const { problemsV2Enabled, precheckProblem } = require("../utils/callReportProblems");
const { buildProblems, buildCallSummary } = require("../utils/callReportView");
const { buildDirectProblems } = require("../controllers/directVideoRoomController");

const at = (s) => new Date(Date.UTC(2026, 11, 8, 10, 0, s));
const failedCamera = { camera: "fail", cameraReason: "in_use", microphone: "pass", udp: "fail", tls: "pass" };

test("off unless set", () => {
  assert.equal(problemsV2Enabled(""), false);
  assert.equal(problemsV2Enabled("0"), false);
  assert.equal(problemsV2Enabled("1"), true);
});

test("a failed check is named with its reason; one blocked relay and a clean check are not problems", () => {
  const problem = precheckProblem({ type: "precall_check", at: at(0), who: "Patient", checks: failedCamera });
  assert.equal(problem.label, "Pre-call check failed: camera fail (in use by another app)");
  assert.equal(precheckProblem({ type: "precall_check", checks: { camera: "pass", udp: "fail", tls: "pass" } }), null);
  assert.match(precheckProblem({ type: "precall_check", checks: { udp: "fail", tls: "fail" } }).label, /UDP relay fail, TLS relay fail/);
});

const appointment = (...events) => ({ events: events.map(([s, type, role, detail]) => ({ at: at(s), type, role, detail })) });
const dropAfterLeave = appointment(
  [1, "joined", "doctor"], [2, "joined", "patient"], [3, "left", "doctor", { how: "explicit" }],
  [4, "disconnected", "patient", { reason: "ping timeout" }],
);

test("appointment report, flag off: no pre-check problems and no severity", () => {
  const report = appointment([1, "precall_check", "patient", { checks: failedCamera }], [2, "gate_abandoned", "patient", { checks: failedCamera }]);
  assert.deepEqual(buildProblems(report, { v2: false }), []);
  assert.equal("severity" in buildProblems(dropAfterLeave, { v2: false })[0], false);
});

test("appointment report: pre-check problems, and a drop after the other left is low and not counted", () => {
  const report = appointment([1, "precall_check", "patient", { checks: failedCamera }], [2, "gate_abandoned", "patient", { checks: failedCamera }]);
  assert.equal(buildProblems(report, { v2: true }).length, 2);
  assert.equal(buildProblems(dropAfterLeave, { v2: true })[0].severity, "low");
  const summary = buildCallSummary(dropAfterLeave, 0, { v2: true });
  assert.equal(summary.hasProblem, false);
  assert.equal(summary.problemCount, 0);
  assert.equal(summary.firstProblem, "");
});

test("appointment report: once the other is back, a drop counts again", () => {
  const report = appointment(
    [1, "left", "doctor", { how: "explicit" }], [2, "rejoined", "doctor"],
    [3, "disconnected", "patient", { reason: "ping timeout" }],
  );
  assert.equal(buildProblems(report, { v2: true })[0].severity, undefined);
});

const direct = (...events) => events.map(([s, type, guestId, detail]) => ({
  createdAt: at(s), type, guestId, role: guestId === "d" ? "doctor" : "patient", detail,
}));
const directDrop = direct(
  [1, "joined", "d"], [2, "joined", "p"], [3, "seat_released", "d"],
  [4, "disconnected", "p", { disconnect_reason: "network_lost" }],
);

test("direct report, flag off: only disconnect reasons, no severity", () => {
  assert.deepEqual(buildDirectProblems(direct([1, "precall_check", "p", { checks: failedCamera }]), { v2: false }), []);
  assert.equal("severity" in buildDirectProblems(directDrop, { v2: false })[0], false);
});

test("direct report: pre-check problem listed, drop after the other left is low, and not after they return", () => {
  assert.match(buildDirectProblems(direct([1, "precall_check", "p", { checks: failedCamera }]), { v2: true })[0].label, /Pre-call check failed/);
  assert.equal(buildDirectProblems(directDrop, { v2: true })[0].severity, "low");
  const back = direct([1, "joined", "p"], [2, "seat_released", "d"], [3, "joined", "d"], [4, "disconnected", "p", { disconnect_reason: "network_lost" }]);
  assert.equal(buildDirectProblems(back, { v2: true })[0].severity, undefined);
});
