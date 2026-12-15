// CALL_REPORT_V3: readable reasons, who did it, VPN/proxy hints, where people connected from.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  callReportV3Enabled, readableDisconnect, isHostingNetwork, vpnHint, HINT_TEXT,
} = require("../utils/callReportV3");
const ipNetwork = require("../utils/ipNetwork");
const { createCallReportRecorder } = require("../utils/callReportRecorder");
const { buildCallReportView, describeEvent, buildProblems } = require("../utils/callReportView");

test("the flag is off unless CALL_REPORT_V3 is set to a yes value", () => {
  assert.equal(callReportV3Enabled({}), false);
  assert.equal(callReportV3Enabled({ CALL_REPORT_V3: "0" }), false);
  assert.equal(callReportV3Enabled({ CALL_REPORT_V3: "1" }), true);
  assert.equal(callReportV3Enabled({ CALL_REPORT_V3: "true" }), true);
});

test("socket reasons read as plain sentences; a known app reason wins; unknown stays empty", () => {
  assert.match(readableDisconnect({ socketIoReason: "transport close" }), /Connection closed by their browser or network \(tab closed, laptop slept, network or VPN changed\)/);
  assert.match(readableDisconnect({ socketIoReason: "ping timeout" }), /Their device stopped responding \(phone locked, app in background, or network lost\)/);
  assert.equal(readableDisconnect({ disconnectReason: "left_call", socketIoReason: "transport close" }), "Left the call");
  assert.match(readableDisconnect({ disconnectReason: "unknown", socketIoReason: "ping timeout" }), /stopped responding/);
  assert.equal(readableDisconnect({ disconnectReason: "unknown" }), "");
  assert.equal(readableDisconnect({}), "");
});

test("hosting and VPN networks are told apart from home and mobile ones", () => {
  for (const name of ["Amazon.com, Inc.", "Hetzner Online GmbH", "M247 Europe SRL", "Cloudflare, Inc.", "DigitalOcean, LLC", "Mullvad VPN AB", "Google LLC", "Microsoft Corporation"]) {
    assert.equal(isHostingNetwork(name), true, name);
  }
  for (const name of ["Reliance Jio Infocomm Limited", "Bharti Airtel Ltd.", "Comcast Cable Communications, LLC", "Vodafone Idea Ltd", "", undefined]) {
    assert.equal(isHostingNetwork(name), false, String(name));
  }
});

test("the hint: a different country first, else a hosting network, else nothing (unknown sides give no hint)", () => {
  assert.equal(vpnHint({ ipCountryIso: "US", usualCountryIso: "IN", network: "Comcast" }), "different_country");
  assert.equal(vpnHint({ ipCountryIso: "IN", usualCountryIso: "IN", network: "Hetzner Online GmbH" }), "hosting");
  assert.equal(vpnHint({ ipCountryIso: "IN", usualCountryIso: "IN", network: "Reliance Jio Infocomm Limited" }), "");
  assert.equal(vpnHint({ ipCountryIso: "IN", usualCountryIso: "", network: "Reliance Jio Infocomm Limited" }), "");
  assert.equal(vpnHint({ ipCountryIso: "", usualCountryIso: "IN", network: "" }), "");
  assert.equal(vpnHint({ ipCountryIso: "us", usualCountryIso: "US" }), "");
});

test("the offline lookup gives country and network, never throws, and skips private addresses", async () => {
  const reader = (table) => ({ get: (ip) => table[ip] || null });
  ipNetwork._setReaders({
    country: reader({ "49.36.0.1": { country: { iso_code: "IN", names: { en: "India" } } } }),
    asn: reader({ "49.36.0.1": { autonomous_system_organization: "Reliance Jio Infocomm Limited" } }),
  });
  try {
    assert.deepEqual(await ipNetwork.lookupNetwork("49.36.0.1"), { countryIso: "IN", country: "India", network: "Reliance Jio Infocomm Limited" });
    assert.equal(await ipNetwork.lookupNetwork("10.0.0.5"), null);
    assert.equal(await ipNetwork.lookupNetwork("127.0.0.1"), null);
    assert.equal(await ipNetwork.lookupNetwork("8.8.8.8"), null); // not in these tables
    ipNetwork._setReaders({ country: { get() { throw new Error("broken"); } }, asn: null });
    assert.equal(await ipNetwork.lookupNetwork("49.36.0.1"), null);
  } finally {
    ipNetwork._setReaders(null);
  }
  assert.equal(ipNetwork.countryIsoFromName("India"), "IN");
  assert.equal(ipNetwork.countryIsoFromName("in"), "IN");
  assert.equal(ipNetwork.countryIsoFromName("Nowhereland"), "");
});

test("appointment report: a drop reads in plain words only with the flag on, and says who", () => {
  const ev = { type: "disconnected", role: "doctor", detail: { reason: "transport close" } };
  assert.match(describeEvent(ev, { v3: false }), /^Doctor disconnected - the connection closed \(network change, closed tab or app\)$/);
  assert.match(describeEvent(ev, { v3: true }), /^Doctor disconnected - Connection closed by their browser or network/);
  const ping = { type: "disconnected", role: "patient", detail: { reason: "ping timeout" } };
  assert.match(describeEvent(ping, { v3: true }), /^Patient disconnected - Their device stopped responding/);
});

test("the recorder keeps country, network and hint per person and logs a hint once", async () => {
  const ops = [];
  const recorder = createCallReportRecorder({ CallReport: { updateOne: async (f, u, o) => { ops.push({ u, o }); } }, logger: { warn() {} } });
  const APPT = "64b64b64b64b64b64b64b64b";
  await recorder.onJoin({ appointmentId: APPT, role: "doctor", userId: "d1", client: { platform: "web", label: "Web" } });
  await recorder.onNetwork({ appointmentId: APPT, role: "doctor", country: "United States", network: "Amazon.com, Inc.", hint: "different_country" });
  await recorder.onNetwork({ appointmentId: APPT, role: "doctor", country: "United States", network: "Amazon.com, Inc.", hint: "different_country" });
  const writes = ops.slice(1);
  assert.equal(writes[0].u.$set["participants.doctor.country"], "United States");
  assert.equal(writes[0].u.$set["participants.doctor.network"], "Amazon.com, Inc.");
  assert.equal(writes[0].u.$set["participants.doctor.vpnHint"], "different_country");
  assert.equal(writes[0].o.upsert, false, "never creates a report");
  const hintEvents = ops.flatMap((o) => o.u.$push?.events.$each || []).filter((e) => e.type === "network_hint");
  assert.equal(hintEvents.length, 1);
  await recorder.onNetwork({ appointmentId: "64b64b64b64b64b64b65", role: "doctor", country: "India" }); // no report in memory
  assert.equal(ops.length, 3);
});

test("the report shows country, network and the hint, and a hint is a low problem, not a failure", () => {
  const report = {
    kind: "appointment",
    participants: { doctor: { role: "doctor", country: "Germany", network: "Hetzner Online GmbH", vpnHint: "hosting" } },
    events: [{ at: new Date("2026-01-01T10:00:00Z"), type: "network_hint", role: "doctor", detail: { hint: "hosting", country: "Germany", network: "Hetzner Online GmbH" } }],
  };
  const view = buildCallReportView(report);
  assert.equal(view.participants[0].country, "Germany");
  assert.equal(view.participants[0].network, "Hetzner Online GmbH");
  assert.equal(view.participants[0].vpnHintLabel, HINT_TEXT.hosting);
  const prev = process.env.CALL_REPORT_V3;
  process.env.CALL_REPORT_V3 = "1";
  try {
    assert.match(view.timeline.length ? describeEvent(report.events[0]) : "", /Doctor connected from Germany, Hetzner Online GmbH - Hosting\/VPN network/);
    const problems = buildProblems(report);
    assert.equal(problems.length, 1);
    assert.equal(problems[0].severity, "low");
  } finally {
    if (prev === undefined) delete process.env.CALL_REPORT_V3;
    else process.env.CALL_REPORT_V3 = prev;
  }
});
