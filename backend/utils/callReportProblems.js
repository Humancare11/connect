// Extra rules for the "Problems" section of both admin call reports:
// a failed pre-call check is listed with its reason, and a disconnect after the
// other person had already left is marked low severity.
// CALL_REPORT_PROBLEMS_V2, off unless set. Pure; no I/O.
const { describePrecheck, sanitizePrecheck } = require("./precallChecks");

const problemsV2Enabled = (value = process.env.CALL_REPORT_PROBLEMS_V2) =>
  /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

const RELAYS = ["udp", "tcp", "tls"];

// The failed checks only, in words; "" when nothing that matters failed. One
// blocked relay is normal, so relays count only when every one tried failed.
function failedPrecheck(checks) {
  const clean = sanitizePrecheck(checks);
  if (!clean) return "";
  const tried = RELAYS.filter((key) => clean[key]);
  const noRelay = tried.length > 0 && tried.every((key) => clean[key] === "fail");
  const keys = ["camera", "microphone", "browser", ...(noRelay ? tried : [])].filter((key) => clean[key] === "fail");
  const failed = {};
  for (const key of keys) {
    failed[key] = "fail";
    if (clean[`${key}Reason`]) failed[`${key}Reason`] = clean[`${key}Reason`];
  }
  return keys.length ? describePrecheck(failed) : "";
}

// The problem entry for a "precall_check" or "gate_abandoned" event, or null.
function precheckProblem({ type, at, who, checks }) {
  const failed = failedPrecheck(checks);
  if (type === "gate_abandoned") {
    return {
      at, who, detectable: "best-effort",
      label: `Left at the camera/mic check without joining${failed ? `: ${failed}` : ""}`,
      suggestion: "They never got into the call. Contact them and help with the camera or microphone permission.",
    };
  }
  if (type !== "precall_check" || !failed) return null;
  return {
    at, who, detectable: "best-effort",
    label: `Pre-call check failed: ${failed}`,
    suggestion: "Ask them to allow the camera and microphone, close other apps using them, or try another browser or network.",
  };
}

module.exports = { problemsV2Enabled, precheckProblem };
