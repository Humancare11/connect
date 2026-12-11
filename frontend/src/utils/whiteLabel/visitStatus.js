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
      title: "Request received",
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
