// utils/callReportView.js
//
// Turns a stored CallReport (plus the live both-present seconds the recorder
// still holds in memory) into the payload the admin "Call report" page renders:
// the same shape the direct-call report uses - participants, problems,
// timeline - plus a small summary. Pure; no I/O.
const { describeClientLabel } = require("./clientDescriptor");
const { summarizeStats, connectionTypeLabel } = require("./callStatsAggregator");
const { describePrecheck } = require("./precallChecks");
const { describeMediaHealth } = require("./mediaHealth");
const { problemsV2Enabled, precheckProblem } = require("./callReportProblems");
const { callReportV3Enabled, readableDisconnect, HINT_TEXT } = require("./callReportV3");

const ROLE_LABEL = { doctor: "Doctor", patient: "Patient" };
const who = (role) => ROLE_LABEL[role] || "Someone";

const DISCONNECT_REASONS = {
  "ping timeout": "stopped responding (lost network or the device went to sleep)",
  "transport close": "the connection closed (network change, closed tab or app)",
  "transport error": "a network error",
  "client namespace disconnect": "left or closed the page",
  "server namespace disconnect": "was disconnected by the server",
  "server shutting down": "the server was restarting",
};
const NETWORK_REASONS = new Set(["ping timeout", "transport error", "transport close"]);

const dur = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return "";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
};

function describeEvent(event, { v3 = callReportV3Enabled() } = {}) {
  const d = event.detail || {};
  const name = who(event.role);
  if (v3 && event.type === "disconnected") {
    const text = readableDisconnect({ socketIoReason: d.reason });
    if (text) return `${name} disconnected - ${text}`;
  }
  if (v3 && event.type === "network_hint") {
    const where = [d.country, d.network].filter(Boolean).join(", ");
    return `${name} connected${where ? ` from ${where}` : ""} - ${HINT_TEXT[d.hint] || d.hint}`;
  }
  switch (event.type) {
    case "joined":
      return `${name} joined${d.client ? ` from ${d.client}` : ""}`;
    case "rejoined":
      return `${name} came back to the call${d.client ? ` from ${d.client}` : ""}`;
    case "reconnected":
      return `${name} reconnected${d.afterSec ? ` after ${dur(d.afterSec)}` : ""}`;
    case "disconnected":
      return `${name} disconnected - ${DISCONNECT_REASONS[d.reason] || d.reason || "connection lost"}`;
    case "left":
      return d.how === "grace_expired"
        ? `${name} left the call (did not come back after losing connection)`
        : `${name} left the call`;
    case "both_present":
      return "Doctor and patient are both in the call";
    case "call_connected":
      return `Call connected (reported by the ${name.toLowerCase()}'s device)`;
    case "client_changed":
      return `${name} switched device: ${d.from} -> ${d.to}`;
    case "join_denied":
      return `${name}'s attempt to (re)join was refused (${d.reason || "unknown reason"})`;
    case "call_ended":
      return d.reason === "completed"
        ? "The appointment was marked complete - the call was ended"
        : d.reason === "cancelled"
          ? "The appointment was cancelled - the call was ended"
          : "The call was ended by the system";
    case "manual_retry":
      return `${name} tapped Retry`;
    case "ice_restart":
      return `${name}'s connection started an ICE restart`;
    case "pc_rebuild":
      return `${name}'s video connection was rebuilt${d.reason ? ` (${d.reason.replace(/_/g, " ")})` : ""}`;
    case "ice_failed":
      return `${name}'s network path failed`;
    case "media_health":
      return `${name}: ${describeMediaHealth(d.media)}`;
    case "gate_abandoned":
      return `${name} left at the camera/mic check without joining${d.checks ? `: ${describePrecheck(d.checks)}` : ""}`;
    case "precall_check":
      return `${name}'s pre-call check: ${describePrecheck(d.checks)}`;
    default:
      return `${name}: ${event.type}`;
  }
}

function buildProblems(report, { v2 = problemsV2Enabled() } = {}) {
  const problems = [];
  const events = report.events || [];
  // Who has left and not come back, as of the event being read (v2 only).
  const gone = {};
  for (const e of events) {
    const name = who(e.role);
    const d = e.detail || {};
    const before = problems.length;
    if (v2) {
      const precheck = precheckProblem({ type: e.type, at: e.at, who: name, checks: d.checks });
      if (precheck) problems.push(precheck);
    }
    if (e.type === "network_hint" && callReportV3Enabled()) {
      problems.push({
        at: e.at, who: name, label: HINT_TEXT[d.hint] || "Possible VPN or proxy", detectable: "best-effort", severity: "low",
        suggestion: "A VPN or proxy can make a call unstable. Ask them to turn it off and rejoin if the call is poor.",
      });
    }
    if (e.type === "disconnected" && NETWORK_REASONS.has(d.reason)) {
      problems.push({
        at: e.at, who: name, label: `Connection dropped (${d.reason})`, detectable: "server",
        suggestion: "Usually the device lost network, switched networks, or went to sleep. If it keeps happening, ask them to move closer to the router or switch between Wi-Fi and mobile data.",
      });
    } else if (e.type === "left" && d.how === "grace_expired") {
      problems.push({
        at: e.at, who: name, label: "Lost connection and did not come back", detectable: "server",
        suggestion: "They may have closed the app/tab, lost signal for good, or their device was switched off.",
      });
    } else if (e.type === "join_denied") {
      problems.push({
        at: e.at, who: name, label: `Could not (re)join: ${d.reason || "refused"}`, detectable: "server",
        suggestion: d.reason === "server_error" || d.reason === "unauthenticated"
          ? "This is usually temporary (the app retries automatically). If it repeats, check the server logs around this time."
          : "The appointment may have ended or been cancelled.",
      });
    }
    if (v2) {
      const dropped = e.type === "disconnected" || e.type === "left";
      const otherGone = e.role === "doctor" ? gone.patient : e.role === "patient" ? gone.doctor : false;
      if (dropped && otherGone && problems.length > before) problems[problems.length - 1].severity = "low";
      if (e.type === "left") gone[e.role] = true;
      else if (["joined", "rejoined", "reconnected"].includes(e.type)) gone[e.role] = false;
    }
  }
  const p = report.participants || {};
  for (const role of ["doctor", "patient"]) {
    if (p[role] && p[role].reconnects >= 3) {
      problems.push({
        at: p[role].lastSeenAt || report.lastActivityAt, who: who(role), label: `Unstable connection (${p[role].reconnects} reconnects)`, detectable: "server",
        suggestion: "Repeated drops point to a weak or switching network on their side.",
      });
    }
  }
  for (const role of ["doctor", "patient"]) {
    const s = summarizeStats(p[role]?.stats);
    if (!s) continue;
    const at = s.lastSampleAt || report.lastActivityAt;
    if (s.packetLossPct.avg !== null && s.packetLossPct.avg >= 5) {
      problems.push({
        at, who: who(role), label: `High packet loss (average ${s.packetLossPct.avg}%)`, detectable: "server",
        suggestion: "Audio and video break up when many packets are lost - usually a weak Wi-Fi or mobile signal.",
      });
    }
    if (s.rttMs.avg !== null && s.rttMs.avg >= 400) {
      problems.push({
        at, who: who(role), label: `High delay (average round trip ${s.rttMs.avg} ms)`, detectable: "server",
        suggestion: "A slow or distant network path; conversation feels laggy. Try another network.",
      });
    }
    const q = s.qualityCounts || {};
    const total = Object.values(q).reduce((a, b) => a + b, 0);
    if (total >= 3 && (q.poor || 0) / total >= 0.3) {
      problems.push({
        at, who: who(role), label: `Poor connection quality for ${Math.round(((q.poor || 0) / total) * 100)}% of the call`, detectable: "best-effort",
        suggestion: "Quality is measured by the device itself while the call is running.",
      });
    }
  }
  if (report.bothPresentAt && !report.connectedAt) {
    problems.push({
      at: report.bothPresentAt, who: "Call", label: "Both joined but the video call never connected", detectable: "server",
      suggestion: "Often a firewall/NAT issue between the two networks, or a blocked camera/microphone. Ask them to try another network.",
    });
  }
  return problems.sort((a, b) => new Date(a.at) - new Date(b.at));
}

function buildParticipants(report) {
  const p = report.participants || {};
  return ["doctor", "patient"]
    .filter((role) => p[role])
    .map((role) => {
      const x = p[role];
      const stats = summarizeStats(x.stats);
      return {
        key: role,
        role,
        joinedFrom: describeClientLabel(x),
        platform: x.platform || "unknown",
        appVersion: x.appVersion || "",
        platformSource: x.platformSource || "",
        device: x.deviceModel || "",
        firstJoinedAt: x.firstJoinedAt || null,
        lastSeenAt: x.lastSeenAt || null,
        leftAt: x.leftAt || null,
        joins: x.joins || 0,
        reconnects: x.reconnects || 0,
        disconnects: x.disconnects || 0,
        connectionState: x.connectionState || "unknown",
        maskedIp: x.maskedIp || "",
        country: x.country || "",
        network: x.network || "",
        vpnHint: x.vpnHint || "",
        vpnHintLabel: HINT_TEXT[x.vpnHint] || "",
        statsReceived: Boolean(stats),
        stats: stats,
        connectionType: stats ? connectionTypeLabel(stats.iceType) : "",
        quality: stats ? stats.lastQuality || "" : "",
      };
    });
}

function buildCallReportView(report, { openSegmentSec = 0 } = {}) {
  if (!report) {
    return { empty: true, participants: [], problems: [], timeline: [], summary: null };
  }
  const durationSec = (report.durationSec || 0) + openSegmentSec;
  return {
    empty: false,
    kind: report.kind,
    summary: {
      firstActivityAt: report.firstActivityAt || null,
      bothPresentAt: report.bothPresentAt || null,
      connected: Boolean(report.connectedAt),
      connectedAt: report.connectedAt || null,
      connectedSource: report.connectedSource || "",
      callEndedAt: report.callEndedAt || null,
      durationSec,
      durationLabel: dur(durationSec),
      endReason: report.endReason || "",
      inProgress: openSegmentSec > 0,
    },
    participants: buildParticipants(report),
    problems: buildProblems(report),
    timeline: (report.events || []).map((e) => ({
      at: e.at, type: e.type, role: e.role || "", summary: describeEvent(e),
    })),
  };
}

// Compact row for the admin appointment list: is there a report, how long, did it
// connect, was anything wrong.
function buildCallSummary(report, openSegmentSec = 0, options) {
  if (!report) return null;
  const durationSec = (report.durationSec || 0) + openSegmentSec;
  // Low-severity entries stay in the report but do not flag the call.
  const problems = buildProblems(report, options).filter((p) => p.severity !== "low");
  return {
    durationSec,
    durationLabel: dur(durationSec),
    connected: Boolean(report.connectedAt),
    inProgress: openSegmentSec > 0,
    problemCount: problems.length,
    hasProblem: problems.length > 0,
    firstProblem: problems[0] ? `${problems[0].who}: ${problems[0].label}` : "",
    endReason: report.endReason || "",
  };
}

module.exports = { buildCallReportView, buildCallSummary, describeEvent, buildProblems, dur };
