// What the visit Status screen and the Home "active visit" card say about an appointment card (the object from
// serializeAppointmentCard). Plain functions so they can be tested (visitStatus.test.mjs).
import { VISIT_LABEL } from "./visitFlow.js";

// "Dr. Priya Raman" and "Priya Raman" both -> "Dr. Priya Raman".
export const doctorLabel = (name) => (name ? `Dr. ${String(name).replace(/^dr\.?\s*/i, "")}` : "");

// Where in the three-step timeline this visit is: "matching" (no doctor yet), "assigned" (waiting for the doctor to
// confirm), "confirmed" (doctor confirmed), "done".
export function visitPhase(card) {
  if (!card) return "matching";
  if (card.stage === "completed") return "done";
  if (card.stage === "confirmed") return "confirmed";
  return card.step >= 1 && card.doctorName ? "assigned" : "matching";
}

// The timeline: Request sent -> Care team matching a doctor -> Your visit. `whenText` is the readable time.
export function timelineFor(card, whenText = "") {
  const phase = visitPhase(card);
  const doctor = doctorLabel(card?.doctorName);
  const type = VISIT_LABEL[card?.consultationType] || VISIT_LABEL.video;
  const sent = { label: "Request sent", sub: [card?.specialty, type].filter(Boolean).join(" · "), state: "done" };
  if (phase === "matching") {
    return {
      title: "Request sent",
      steps: [
        sent,
        { label: "Care team matching a doctor", sub: "We'll notify you here as soon as a doctor is assigned", state: "now" },
        { label: "Your visit", sub: "Time confirmed after matching", state: "" },
      ],
    };
  }
  if (phase === "assigned") {
    return {
      title: "Doctor assigned",
      steps: [
        sent,
        { label: "Care team matching a doctor", sub: `${doctor} assigned, waiting for confirmation`, state: "done" },
        { label: "Your visit", sub: "Waiting for the doctor to confirm", state: "now" },
      ],
    };
  }
  return {
    title: "Your doctor is ready",
    steps: [
      sent,
      { label: "Care team matching a doctor", sub: `${doctor} confirmed`, state: "done" },
      { label: "Your visit", sub: whenText, state: phase === "done" ? "done" : "now" },
    ],
  };
}

// The Home card for the visit that needs attention: a confirmed one first, then a pending one (soonest first). null when none.
export function activeVisit(cards) {
  const open = (Array.isArray(cards) ? cards : []).filter((c) => c.stage === "confirmed" || c.stage === "pending");
  const byStart = (a, b) => (a.startsAt || "￿") < (b.startsAt || "￿") ? -1 : 1;
  return open.filter((c) => c.stage === "confirmed").sort(byStart)[0] || open.sort(byStart)[0] || null;
}

// [title, subtitle] of the Home card.
export function visitCardText(card, whenText = "") {
  const phase = visitPhase(card);
  if (phase === "matching") return ["Request sent", "Matching you with a licensed doctor"];
  if (phase === "assigned") return [`${doctorLabel(card.doctorName)} assigned`, "Waiting for the doctor to confirm"];
  const join = (card.consultationType || "video") === "video" ? "tap to join" : "tap for details";
  return [doctorLabel(card.doctorName) || "Your visit is confirmed", [whenText, join].filter(Boolean).join(" · ")];
}

// How many minutes before a confirmed video visit the Join button opens on the Home card.
export const JOIN_OPENS_MIN = 10;

// Is the Join button open for this visit at `now` (ms)? Open from JOIN_OPENS_MIN minutes before the start. A visit
// without a start time is never held back. This only decides what the Home card shows; the call route has its own checks.
export function joinOpen(card, now = Date.now()) {
  const start = Date.parse(card?.startsAt || "");
  if (!Number.isFinite(start)) return true;
  return now >= start - JOIN_OPENS_MIN * 60 * 1000;
}

// The Home top card, as data. `active` is activeVisit(items); `items` is every visit. Returns null when there is
// nothing to show yet (a new visitor: the welcome card takes its place). `tone` picks the dot colour.
//   ready      Doctor ready (video, from 10 minutes before): Join video visit + View details
//   confirmed  Confirmed (video before that): disabled "Opens 10 min before" + View details; other types: View details
//   requested  Request sent (no doctor yet, or waiting for the doctor to confirm): View details
//   none       No upcoming visit, a visit was completed: "Need care again?"
export function homeCardState(active, items, now = Date.now()) {
  if (!active) {
    const hadVisit = (Array.isArray(items) ? items : []).some((c) => c.stage === "completed");
    if (!hadVisit) return null;
    return {
      key: "none",
      tone: "none",
      label: "No upcoming visit",
      title: "Need care again?",
      sub: "Your last visit is complete. Your records are saved.",
      join: null,
    };
  }
  const phase = visitPhase(active);
  if (phase === "matching" || phase === "assigned") {
    const [title, sub] = visitCardText(active);
    return { key: "requested", tone: "wait", label: "Request sent", title, sub, join: null };
  }
  const video = (active.consultationType || "video") === "video";
  const open = video && joinOpen(active, now);
  return {
    key: open ? "ready" : "confirmed",
    tone: open ? "" : "soon",
    label: open ? "Doctor ready" : "Confirmed",
    title: doctorLabel(active.doctorName) || "Your visit is confirmed",
    sub: [active.specialty, VISIT_LABEL[active.consultationType] || VISIT_LABEL.video].filter(Boolean).join(" · "),
    join: video ? (open ? "open" : "locked") : null,
  };
}
