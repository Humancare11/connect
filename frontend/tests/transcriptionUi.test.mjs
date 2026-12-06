// The live transcript screens: pure UI logic (uiModel) and the components rendered to HTML with Vite's SSR loader.
// Run: node --test tests/transcriptionUi.test.mjs (from frontend/)
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import * as ui from "../src/features/translation/uiModel.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let React;
let render;
let mods;
let outDir;

before(async () => {
  const res = await build({
    root, configFile: false, logLevel: "silent",
    plugins: [(await import("@vitejs/plugin-react")).default()],
    define: { "process.env.NODE_ENV": JSON.stringify("test") },
    ssr: { noExternal: true },
    build: { ssr: path.join(root, "tests/helpers/uiEntry.jsx"), write: false, minify: false, rollupOptions: { output: { format: "esm", entryFileNames: "ui.mjs" } } },
  });
  const out = (Array.isArray(res) ? res[0] : res).output;
  const entry = out.find((o) => o.type === "chunk" && o.isEntry);
  outDir = fs.mkdtempSync(path.join(os.tmpdir(), "hc-ui-test-"));
  for (const o of out) if (o.type === "chunk") fs.writeFileSync(path.join(outDir, o.fileName), o.code);
  const m = await import(pathToFileURL(path.join(outDir, entry.fileName)).href);
  React = m.React;
  render = (el) => m.renderToStaticMarkup(el);
  mods = { buttons: m.buttons, language: m.language, transcript: m.transcript, overlay: m.overlay };
});
after(() => { if (outDir) fs.rmSync(outDir, { recursive: true, force: true }); });

const h = (...a) => React.createElement(...a);
const noop = () => {};
const actions = { unlockAudio: noop, setReadLanguage: noop, setSubtitlesEnabled: noop, setVoiceEnabled: noop, dismissHint: noop };
const baseState = { phase: "running", readLang: "none", subtitlesEnabled: true, voiceEnabled: true, voiceBreakerTripped: false, subtitle: null, transcript: [], hint: null, peerReadLang: "none", peerSpeechLang: "", reconnecting: false };

// ---------- uiModel ----------
test("language list: Real voice is first, also while searching, and is the selected row by default", () => {
  const all = ui.buildLanguageRows({});
  assert.equal(all.rows[0].name, "Real voice (no translation)");
  assert.equal(all.rows[0].selected, true);
  assert.ok(all.rows.length > 90);
  const s = ui.buildLanguageRows({ query: "hindi", selected: "hi" });
  assert.equal(s.rows[0].isNone, true);
  assert.equal(s.rows[0].selected, false);
  assert.ok(s.rows.some((r) => r.code === "hi" && r.selected));
  assert.equal(ui.buildLanguageRows({ query: "zzzzqq" }).noResults, true);
});

test("language rows: the only note is about the translated VOICE (what I hear); nothing about my own speech", () => {
  const rows = ui.buildLanguageRows({}).rows.filter((r) => r.note);
  assert.ok(rows.length > 0);
  assert.ok(rows.every((r) => r.note === "Subtitles only: no translated voice in this language."), "one correct text");
  assert.equal(ui.NO_VOICE_NOTE, "Subtitles only: no translated voice in this language.");
  assert.equal(ui.NO_SPEECH_NOTE_OWN, undefined, "the old, misleading note is gone");
  for (const r of ui.buildLanguageRows({}).rows) assert.doesNotMatch(r.note || "", /own speech|cannot be transcribed/);
  // a language Azure cannot transcribe but CAN speak has no note at all: hearing it does not depend on recognising it
  const speakable = ui.buildLanguageRows({}).rows.filter((r) => !r.isNone && !r.note);
  assert.ok(speakable.length > 50);
  assert.equal(ui.selectedNote("ht"), "Subtitles only: no translated voice in this language.");
  assert.match(ui.selectedNote("de"), /You will hear and read the other person in German\./);
});

test("doctor banner only for a doctor, and only when the patient's DETECTED speech language cannot be transcribed", () => {
  const note = "Patient's speech in this language cannot be transcribed.";
  assert.equal(ui.peerUnsupportedNote("doctor", "ht-HT"), note, "a language Azure has no speech recognition for");
  assert.equal(ui.peerUnsupportedNote("patient", "ht-HT"), "");
  assert.equal(ui.peerUnsupportedNote("doctor", "de-DE"), "");
  assert.equal(ui.peerUnsupportedNote("doctor", "hi-IN"), "");
  assert.equal(ui.peerUnsupportedNote("doctor", "en-us"), "", "locale case does not matter");
  assert.equal(ui.peerUnsupportedNote("doctor", "none"), "");
  assert.equal(ui.peerUnsupportedNote("doctor", ""), "", "nothing detected yet: nothing is claimed");
});

test("transcript list hides echo, unclear and unfinished lines; translation shown only when different", () => {
  const list = [
    { id: 1, final: true, text: "hello", tr: { de: "hallo" } },
    { id: 2, final: true, text: "echo", flags: { echo: true } },
    { id: 3, final: true, text: "mumble", tier: "unclear" },
    { id: 4, final: false, text: "partial" },
    { id: 5, final: true, text: "faint", tier: "low" },
  ];
  assert.deepEqual(ui.visibleTranscript(list).map((e) => e.id), [1, 5]);
  assert.equal(ui.translationFor(list[0], "de"), "hallo");
  assert.equal(ui.translationFor(list[0], "none"), "");
  assert.equal(ui.translationFor({ text: "Hi", tr: { en: "hi" } }, "none"), "");
  assert.equal(ui.translationFor({ text: "Hallo", tr: { en: "Hello" } }, "none"), "Hello");
  assert.deepEqual(ui.visibleTranscript(null), []);
});

test("badge, speaker labels and clock", () => {
  assert.equal(ui.languageBadge("none"), "");
  assert.equal(ui.languageBadge("de"), "DE");
  assert.equal(ui.speakerLabel({ who: "me" }), "You");
  assert.equal(ui.speakerLabel({ who: "peer", from: "doctor" }), "Doctor");
  assert.equal(ui.speakerLabel({ who: "peer", from: "patient" }), "Patient");
  assert.equal(ui.formatClock(NaN), "");
  assert.match(ui.formatClock(Date.now()), /^\d\d:\d\d$/);
});

// ---------- components ----------
test("buttons: label, language badge and active state", () => {
  const { LanguageButton, TranscriptButton } = mods.buttons;
  const off = render(h(LanguageButton, { language: "none" }));
  assert.match(off, /Language/);
  assert.doesNotMatch(off, /hc-vc__badge/);
  assert.doesNotMatch(off, /hc-vc__btn--active/);
  const on = render(h(LanguageButton, { language: "de" }));
  assert.match(on, /hc-vc__btn--active/);
  assert.match(on, />DE</);
  assert.match(render(h(TranscriptButton, {})), /Transcript/);
});

test("language panel: closed renders nothing; open shows Real voice first, scroll guard, toggles and the machine note", () => {
  const P = mods.language.default;
  assert.equal(render(h(P, { open: false, onClose: noop, state: baseState, actions })), "");
  const html = render(h(P, { open: true, onClose: noop, state: baseState, actions }));
  assert.ok(html.indexOf("Real voice (no translation)") < html.indexOf("Afrikaans") || !html.includes("Afrikaans"));
  assert.match(html, /data-lenis-prevent/);
  assert.match(html, /Search languages/);
  assert.match(html, /Show subtitles/);
  assert.match(html, /Hear translated voice/);
  assert.match(html, /Machine-translated, may contain errors/);
  // toggles are disabled while "Real voice" is chosen
  assert.equal((html.match(/disabled=""/g) || []).length, 2);
  const picked = render(h(P, { open: true, onClose: noop, state: { ...baseState, readLang: "de" }, actions }));
  assert.equal((picked.match(/disabled=""/g) || []).length, 0);
  const tripped = render(h(P, { open: true, onClose: noop, state: { ...baseState, readLang: "de", voiceBreakerTripped: true }, actions }));
  assert.match(tripped, /switched off because/);
});

test("transcript panel: empty text, lines with speaker, original and translation, hidden echo", () => {
  const P = mods.transcript.default;
  assert.equal(render(h(P, { open: false, onClose: noop, state: baseState })), "");
  assert.match(render(h(P, { open: true, onClose: noop, state: baseState })), /will appear here/);
  const state = { ...baseState, readLang: "de", transcript: [
    { id: "a", final: true, who: "me", text: "Good morning", at: 0, tr: { de: "Guten Morgen" } },
    { id: "b", final: true, who: "peer", from: "patient", text: "secret echo", at: 0, flags: { echo: true } },
  ] };
  const html = render(h(P, { open: true, onClose: noop, state }));
  assert.match(html, /You/);
  assert.match(html, /Good morning/);
  assert.match(html, /Guten Morgen/);
  assert.doesNotMatch(html, /secret echo/);
  assert.match(html, /data-lenis-prevent/);
});

test("overlay: nothing unless the engine is running (flag off = today's call screen)", () => {
  const O = mods.overlay.default;
  for (const phase of ["off", "idle", "starting", "stopped", undefined]) {
    assert.equal(render(h(O, { state: { ...baseState, phase }, actions, role: "doctor" })), "", String(phase));
  }
  assert.equal(render(h(O, { state: null, actions, role: "doctor" })), "");
});

test("overlay: both languages are on the screen (You: ... - Doctor: ...) and the consent question needs a language before Yes", () => {
  const O = mods.overlay.default;
  const html = render(h(O, { state: { ...baseState, speakLang: "hi", peerReadLang: "en" }, actions, role: "patient" }));
  assert.match(html, /You: <strong>Hindi<\/strong>/);
  assert.match(html, /Doctor: <strong>English<\/strong>/);
  assert.match(html, />Change</);
  const doc = render(h(O, { state: { ...baseState, speakLang: "en", peerReadLang: "none" }, actions, role: "doctor" }));
  assert.match(doc, /Patient: <strong>not chosen yet<\/strong>/);
  const ask = (speakLang, speakDefault) => render(h(O, { state: { ...baseState, speakLang, consent: { status: "ask", note: "", saving: false, speakDefault } }, actions, role: "patient" }));
  assert.match(ask("none", ""), /<button[^>]*disabled=""[^>]*>Yes<\/button>/, "no language chosen: Yes is disabled");
  assert.doesNotMatch(ask("hi", ""), /<button[^>]*disabled=""[^>]*>Yes<\/button>/, "a chosen language enables Yes");
  assert.doesNotMatch(ask("none", "hi"), /<button[^>]*disabled=""[^>]*>Yes<\/button>/, "a profile language is preselected");
  assert.match(ask("none", ""), /Your language/);
});

test("overlay: badge and notice while running; reconnecting, banner and hint only when they apply", () => {
  const O = mods.overlay.default;
  const html = render(h(O, { state: baseState, actions, role: "patient" }));
  assert.match(html, /Transcribing/);
  assert.match(html, /This call is being transcribed\./);
  assert.match(html, /Other voices nearby may be transcribed\./);
  assert.doesNotMatch(html, /reconnecting/);
  assert.doesNotMatch(html, /cannot be transcribed/);
  assert.doesNotMatch(html, /Turn on translation/);

  const rec = render(h(O, { state: { ...baseState, reconnecting: true }, actions, role: "patient" }));
  assert.match(rec, /Subtitles unavailable, reconnecting…/);

  // The banner follows the DETECTED speech language of the patient, never the language the patient picked to hear.
  const unsupported = "ht"; // Haitian Creole: cannot be transcribed
  const picked = render(h(O, { state: { ...baseState, peerReadLang: unsupported }, actions, role: "doctor" }));
  assert.doesNotMatch(picked, /cannot be transcribed/, "the patient only picked a language to hear: no banner");
  const spokenOk = render(h(O, { state: { ...baseState, peerReadLang: unsupported, peerSpeechLang: "hi-IN" }, actions, role: "doctor" }));
  assert.doesNotMatch(spokenOk, /cannot be transcribed/, "Hindi is detected and transcribed: no banner");
  const doc = render(h(O, { state: { ...baseState, peerSpeechLang: "ht-HT" }, actions, role: "doctor" }));
  assert.match(doc, /Patient&#x27;s speech in this language cannot be transcribed\./);
  const pat = render(h(O, { state: { ...baseState, peerSpeechLang: "ht-HT" }, actions, role: "patient" }));
  assert.doesNotMatch(pat, /Patient&#x27;s speech/);
  assert.equal(ui.peerUnsupportedNote("doctor", ""), "", "nothing detected yet");

  const hint = { code: "hi", name: "Hindi" };
  const d = render(h(O, { state: { ...baseState, hint }, actions, role: "doctor" }));
  assert.match(d, /Patient is speaking Hindi\. Turn on translation\?/);
  const p = render(h(O, { state: { ...baseState, hint }, actions, role: "patient" }));
  assert.doesNotMatch(p, /Turn on translation/);
});

test("subtitles: lighter style for unclear text, nothing when empty, no machine note for a sentence that was not translated", () => {
  const O = mods.overlay.default;
  const plain = render(h(O, { state: { ...baseState, subtitle: { text: "Hello there", final: true, lighter: false } }, actions, role: "patient" }));
  assert.match(plain, /Hello there/);
  assert.doesNotMatch(plain, /Machine-translated/, "the speaker's own words in my language are not a machine translation");
  assert.doesNotMatch(plain, /hc-tr__subtitle--lighter/);
  const light = render(h(O, { state: { ...baseState, subtitle: { text: "maybe", final: true, lighter: true } }, actions, role: "patient" }));
  assert.match(light, /hc-tr__subtitle--lighter/);
  assert.doesNotMatch(render(h(O, { state: baseState, actions, role: "patient" })), /hc-tr__subtitles/);
});

test("subtitles: a translated sentence shows the original small on top, the translation larger below, and the machine-translated badge", () => {
  const S = mods.overlay.Subtitles;
  const html = render(h(S, { subtitle: { id: "t", text: "I have a headache", original: "मुझे सिरदर्द है", translated: true, final: true } }));
  const original = html.indexOf("hc-tr__subtitle-original");
  const translation = html.indexOf('class="hc-tr__subtitle ');
  assert.ok(original > -1 && translation > original, "the original comes first");
  assert.match(html, /मुझे सिरदर्द है/);
  assert.match(html, /I have a headache/);
  assert.match(html, /Machine-translated, may contain errors/);
  // not translated, or nothing to show above: just the text
  assert.doesNotMatch(render(h(S, { subtitle: { id: "u", text: "Hello", original: "Hello", translated: false, final: true } })), /hc-tr__subtitle-original|Machine-translated/);
  assert.doesNotMatch(render(h(S, { subtitle: { id: "v", text: "Same", original: "Same", translated: true, final: true } })), /hc-tr__subtitle-original/);
});

test("the notice at the start of the call also says that a translation is made by a machine and may contain errors", () => {
  const html = render(h(mods.overlay.TranscribingNotice, { onDismiss() {} }));
  assert.match(html, /This call is being transcribed\./);
  assert.match(html, /made by a machine and may contain errors/);
});

test("consent: the question (Yes / No), the wait, the saving note and the off state, each with its own buttons; nothing before the other side answers", () => {
  const O = mods.overlay.default;
  const withConsent = (consent, extra = {}) => render(h(O, { state: { ...baseState, phase: "idle", consent, ...extra }, actions, role: "patient" }));
  const ask = withConsent({ status: "ask", note: "", saving: false });
  assert.match(ask, /Turn on translation and transcript\?/);
  assert.match(ask, /Nothing is recorded until you both say Yes/);
  assert.match(ask, />Yes</);
  assert.match(ask, />No</);
  assert.doesNotMatch(ask, /This call is being transcribed|hc-tr__badge/, "no badge, no transcript notice before the yes");
  const saving = withConsent({ status: "waiting", note: "", saving: true });
  assert.match(saving, /Saving your answer/);
  assert.doesNotMatch(saving, />Cancel</, "no cancel while the answer is being saved");
  const waiting = withConsent({ status: "waiting", note: "", saving: false });
  assert.match(waiting, /Waiting for the other person to agree/);
  assert.match(waiting, />Cancel</);
  const off = withConsent({ status: "off", note: "The other person turned off the translation and transcript.", saving: false });
  assert.match(off, /Translation and transcript are off\./);
  assert.match(off, /The other person turned off/);
  assert.match(off, />Turn on</);
  assert.equal(withConsent({ status: "hidden", note: "", saving: false }), "", "nothing until the other side has answered");
  const failed = withConsent({ status: "ask", note: "Could not save your answer. Please try again.", saving: false });
  assert.match(failed, /Could not save your answer/);
});

test("consent: while it is on, the Transcribing badge and a Turn off button show; with the old notice mode there is no such button", () => {
  const O = mods.overlay.default;
  const on = render(h(O, { state: { ...baseState, consent: { status: "on", note: "", saving: false } }, actions, role: "doctor" }));
  assert.match(on, /Transcribing/);
  assert.match(on, />Turn off</);
  assert.doesNotMatch(render(h(O, { state: baseState, actions, role: "doctor" })), /Turn off/);
});

test("the unavailable phase still shows the badge and the reconnect pill", () => {
  const O = mods.overlay.default;
  const html = render(h(O, { state: { ...baseState, phase: "unavailable", reconnecting: true }, actions, role: "patient" }));
  assert.match(html, /Transcribing/);
  assert.match(html, /reconnecting/);
});

test("overlay: the lost-sentence messages, the wrong-language hint, the translation status and the unclear subtitle", () => {
  const O = mods.overlay.default;
  const r = (patch, role = "patient") => render(h(O, { state: { ...baseState, ...patch }, actions, role }));
  assert.match(r({ listenNote: "didnt_catch" }), /Didn&#x27;t catch that - please ask them to repeat/);
  assert.doesNotMatch(r({}), /Didn&#x27;t catch that/);
  assert.match(r({ speakNote: "not_understood" }), /Not understood - please repeat/);
  assert.doesNotMatch(r({}), /Not understood/);
  assert.match(r({ readLang: "de", fellBackToDetection: true }), /You may be speaking a different language than selected/);
  assert.doesNotMatch(r({ readLang: "none", fellBackToDetection: true }), /different language than selected/);
  assert.doesNotMatch(r({ readLang: "de" }), /different language than selected/);
  assert.match(r({ translationStatus: "waiting" }), /Translating…/);
  assert.match(r({ translationStatus: "speaking" }), /Speaking the translation/);
  assert.match(r({ translationStatus: "unavailable" }), /Translation unavailable - you are hearing the original voice/);
  assert.doesNotMatch(r({ translationStatus: "ready" }), /Translating…|Translation unavailable/);
  const unclear = render(h(mods.overlay.Subtitles, { subtitle: { id: "x", text: "Gemurmel", final: true, lighter: true, unclear: true } }));
  assert.match(unclear, /\(unclear\)/);
  assert.match(unclear, /Gemurmel/);
  assert.doesNotMatch(render(h(mods.overlay.Subtitles, { subtitle: { id: "y", text: "Hallo", final: true } })), /unclear/);
});

test("the one-tap 'Which language will you speak?': shown until answered, with Hindi / English / Other / Skip, the browser's language suggested", () => {
  const O = mods.overlay.default;
  const open = render(h(O, { state: { ...baseState, speakAsked: false, speakSuggestion: "hi" }, actions, role: "patient" }));
  assert.match(open, /Which language will you speak\?/);
  for (const label of ["Hindi", "English", "Other…", "Skip"]) assert.match(open, new RegExp(label));
  assert.match(open, /aria-pressed="true"[^>]*>Hindi</, "the suggestion is highlighted");
  assert.match(open, /aria-pressed="false"[^>]*>English</);
  const answered = render(h(O, { state: { ...baseState, speakAsked: true }, actions, role: "patient" }));
  assert.doesNotMatch(answered, /Which language will you speak/);
  const notRunning = render(h(O, { state: { ...baseState, speakAsked: false, phase: "unavailable" }, actions, role: "patient" }));
  assert.doesNotMatch(notRunning, /Which language will you speak/, "only while the engine runs");
});

test("the question's buttons answer through setSpeakLanguage with the language code ('none' = skip), separate from setReadLanguage", () => {
  const src = fs.readFileSync(path.join(root, "src/features/translation/TranscriptionOverlay.jsx"), "utf8");
  assert.match(src, /onClick=\{\(\) => \{ onUnlock\(\); onAnswer\(code\); \}\}/); // every answer also unlocks the audio, inside the tap
  assert.match(src, /onUnlock=\{actions\.unlockAudio\}/);
  assert.match(src, /onAnswer\("none"\)/);
  assert.match(src, /btn\("hi", "Hindi"\)/);
  assert.match(src, /btn\("en", "English"\)/);
  assert.match(src, /actions\.setSpeakLanguage\(code\)/);
  assert.doesNotMatch(src.slice(src.indexOf("export function SpeakPrompt"), src.indexOf("export function TranscribingBadge")), /setReadLanguage/);
});

// ---------- TRANSCRIPT_MODE=terms: the call screen ----------
test("terms mode: only the small Transcribing badge. No question, no notice card, no language chips, no hint asking to turn translation on, no peer language", () => {
  const O = mods.overlay.default;
  const state = { ...baseState, terms: true, speakLang: "none", peerReadLang: "hi", speakAsked: false, hint: { name: "Hindi", locale: "hi-IN" }, peerSpeechLang: "" };
  for (const role of ["doctor", "patient"]) {
    const html = render(h(O, { state, actions, role }));
    assert.match(html, /Transcribing/, `${role}: the badge is there`);
    for (const bad of ["Turn on translation", "Which language will you speak", "Your language", "Hindi", "You:", "Patient:", "Doctor:", "not chosen", ">Yes<", ">No<", ">Skip<", ui.NOTICE_LINE_1, "Turn off"]) {
      assert.ok(!html.includes(bad), `${role}: "${bad}" must not be on the call screen`);
    }
    assert.ok(!/<button/.test(html), `${role}: nothing to tap, nothing blocks the call`);
  }
  assert.equal(render(h(O, { state: { ...state, phase: "idle" }, actions, role: "patient" })), "", "nothing before the engine runs");
});

test("terms mode: the live status lines and the subtitles still show (they are not questions)", () => {
  const O = mods.overlay.default;
  const state = { ...baseState, terms: true, reconnecting: true, speakNote: "not_understood", subtitle: { id: "x", text: "How are you?", final: true } };
  const html = render(h(O, { state, actions, role: "patient" }));
  assert.ok(html.includes(ui.RECONNECTING_TEXT) && html.includes(ui.NOT_UNDERSTOOD_TEXT) && html.includes("How are you?"));
});

test("the old overlay is unchanged outside terms mode (the notice card is still there)", () => {
  const O = mods.overlay.default;
  const html = render(h(O, { state: { ...baseState, terms: false }, actions, role: "patient" }));
  assert.ok(html.includes(ui.NOTICE_LINE_1));
});

test("terms mode: the LANGUAGE panel says what you speak is detected and that the other person does not see your choice; the old text stays outside terms", () => {
  const L = mods.language.default;
  const open = (terms) => render(h(L, { open: true, onClose: noop, state: { ...baseState, terms }, actions }));
  assert.ok(open(true).includes(ui.LANGUAGE_HELP_TERMS) && !open(true).includes(ui.LANGUAGE_HELP));
  assert.ok(open(false).includes(ui.LANGUAGE_HELP) && !open(false).includes(ui.LANGUAGE_HELP_TERMS));
  assert.ok(open(true).includes("Real voice (no translation)"), "real voice stays the default first choice");
});

// ---------- the call screen's transcript parts, as the call page mounts them (the hook-based parts cannot be rendered on the server with live state,
// so what makes them show or hide is checked in the source, and what they draw is checked above on the overlay itself) ----------
const readSrc = (rel) => fs.readFileSync(path.join(root, rel), "utf8").replace(/\r\n/g, "\n");

test("source check: in terms mode there is no consent controller, so the buttons are never hidden and no consent card can exist; the consent mode keeps both", () => {
  const hook = readSrc("src/features/translation/useTranscription.js");
  assert.ok(hook.includes('config && config.mode === "consent"'), "the consent controller is built only for the consent mode");
  assert.ok(!/mode === "terms"[^\n]*createConsentController/.test(hook));
  const parts = readSrc("src/features/translation/CallScreenParts.jsx");
  assert.ok(parts.includes('if (state.consent && state.consent.status !== "on") return null;'), "buttons wait for the consent only when there is a consent object (never in terms mode)");
  assert.ok(parts.includes("<TranscriptionOverlay"), "the call screen mounts the overlay that picks the terms screen from the state");
  const page = readSrc("src/pages/VideoCall.jsx");
  for (const name of ["ConsentPanel", "SpeakChoice", "SpeakPrompt", "LanguageSummary"]) assert.ok(!page.includes(name), `${name} is not mounted by the call page itself`);
});

test("source check: the terms screen does not even reference the question, the chips, the summary line or the hint components", () => {
  const src = readSrc("src/features/translation/TranscriptionOverlay.jsx");
  const body = src.slice(src.indexOf("export function TermsOverlay"), src.indexOf("function ClassicOverlay"));
  assert.ok(body.length > 200);
  for (const name of ["SpeakChoice", "SpeakPrompt", "ConsentPanel", "LanguageSummary", "DoctorHint", "TranscribingNotice", "peerReadLang"]) assert.ok(!body.includes(name), name);
});

test("the consent card and the 'Your language' chips are still drawn by the classic screen (the consent mode keeps them)", () => {
  const O = mods.overlay.default;
  const ask = { ...baseState, phase: "idle", terms: false, consent: { status: "ask", note: "", saving: false, speakDefault: "" } };
  const html = render(h(O, { state: ask, actions, role: "patient" }));
  assert.ok(html.includes("Your language") && html.includes(">Yes<") && html.includes(">No<"));
});
