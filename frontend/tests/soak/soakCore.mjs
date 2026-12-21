// Shared by the simulated soak (simSoak.mjs, node only, runs anywhere) and the two-browser soak (browserSoak.mjs, Playwright on a PC):
// the script of invented sentences, the schedule of trouble (socket drops, offline, token expiry, a stuck voice item, a background tab)
// and the pass marks. Invented sentences only: no real patient audio, no real people.

// Neutral sentences (no drug, no dose, no Hindi in Latin letters), so every line is meant to be shown AND spoken.
const DOCTOR_LINES = [
  ["How are you feeling today", "आज आप कैसा महसूस कर रहे हैं"],
  ["Please tell me when this started", "कृपया मुझे बताइए यह कब शुरू हुआ"],
  ["Have you had any fever this week", "क्या इस हफ्ते आपको बुखार हुआ"],
  ["Let us check again next week", "चलिए अगले हफ्ते फिर से देखते हैं"],
  ["Drink plenty of water and rest", "खूब पानी पिएं और आराम करें"],
  ["Show me where it hurts the most", "मुझे दिखाइए सबसे ज़्यादा तकलीफ़ कहाँ है"],
];
const PATIENT_LINES = [
  ["मुझे कल से सिर में दर्द है", "I have had a headache since yesterday"],
  ["रात को नींद ठीक से नहीं आती", "I do not sleep well at night"],
  ["सुबह थोड़ा बेहतर लगता है", "I feel a little better in the morning"],
  ["मैंने खाना ठीक से खाया", "I ate my food properly"],
  ["खाँसी अब कम हो गई है", "The cough is less now"],
  ["मुझे थोड़ी कमज़ोरी लगती है", "I feel a little weak"],
];

// The n-th line of the call (alternating doctor / patient). Each text is unique (it ends with its number) so it can be traced end to end.
export function scriptLine(n) {
  const doctor = n % 2 === 0;
  const [text, other] = (doctor ? DOCTOR_LINES : PATIENT_LINES)[Math.floor(n / 2) % 6];
  return doctor
    ? { n, speaker: "doctor", text: `${text} ${n}`, lang: "en-IN", tr: { hi: `${other} ${n}`, en: `${text} ${n}` }, conf: 0.9, durationMs: 2600 }
    : { n, speaker: "patient", text: `${text} ${n}`, lang: "hi-IN", tr: { en: `${other} ${n}`, hi: `${text} ${n}` }, conf: 0.9, durationMs: 2600 };
}
export const LINE_EVERY_MS = 6000; // a sentence every 6 s (one side, then the other): about 600 lines an hour

// What goes wrong during the call, and when (ms from the start). quick = 10 min, full = 60 min.
//   drop      the speaker's socket drops for `ms` (it comes back, re-joins the room 0.6 s later)
//   offline   no network at all (socket and HTTP) for 20 s
//   token     Azure closes the recognizer with an authentication error (the token ran out)
//   stuckTts  the next voice item never answers (the voice queue must skip it after 10 s)
//   background the tab is hidden for 30 s (paused, the other side hears the real voice), then comes back
export function schedule(minutes) {
  const ev = [];
  const min = (m) => Math.round(m * 60000);
  for (let m = 5, i = 0; m < minutes; m += 5, i++) ev.push({ at: min(m) - 30000, kind: "drop", role: i % 2 ? "patient" : "doctor", ms: 4000 });
  const add = (frac, e) => ev.push({ at: Math.round(minutes * 60000 * frac), ...e });
  for (const base of minutes >= 30 ? [0, 0.5] : [0]) {
    const span = minutes >= 30 ? 0.5 : 1;
    add(base + 0.2 * span, { kind: "offline", role: "patient", ms: 20000 });
    add(base + 0.45 * span, { kind: "token", role: "doctor" });
    add(base + 0.55 * span, { kind: "stuckTts", role: "patient" });
    add(base + 0.75 * span, { kind: "background", role: "patient", ms: 30000 });
  }
  return ev.sort((a, b) => a.at - b.at);
}

export const PASS = Object.freeze({ stallMs: 10000, memoryGrowthMb: 40 });

// The pass marks for ONE listening side.
//   saved      ids of the lines the other side saved to the server (from that side's uploads)
//   delivered  ids of the other side's lines this side got (live or backfilled), first time only
//   cleanLatencies  ms from "said" to "shown here" for lines said while both sides were connected, in the room and visible
//   voice      { expected, played, skippedOnPurpose }  expected = lines shown live that should be spoken
export function judgeSide({ role, saved, delivered, cleanLatencies, voice, memory }) {
  const savedSet = new Set(saved), gotSet = new Set(delivered);
  const missing = [...savedSet].filter((id) => !gotSet.has(id));
  const extra = [...gotSet].filter((id) => !savedSet.has(id));
  const maxStall = cleanLatencies.length ? Math.max(...cleanLatencies) : 0;
  const stalls = cleanLatencies.filter((ms) => ms > PASS.stallMs).length;
  const voiceOk = voice.played + voice.skippedOnPurpose === voice.expected;
  const memoryOk = memory === null || memory === undefined || memory.growthMb <= PASS.memoryGrowthMb;
  return {
    role, saved: savedSet.size, delivered: gotSet.size, missing: missing.length, extra: extra.length, maxCleanLatencyMs: maxStall, stallsOver10s: stalls,
    voiceExpected: voice.expected, voicePlayed: voice.played, voiceSkippedOnPurpose: voice.skippedOnPurpose, memory: memory || null,
    pass: { deliveredEqualsSaved: missing.length === 0 && extra.length === 0, noStall: stalls === 0, voice: voiceOk, memory: memoryOk },
    ok: missing.length === 0 && extra.length === 0 && stalls === 0 && voiceOk && memoryOk,
    missingIds: missing.slice(0, 10), extraIds: extra.slice(0, 10),
  };
}
