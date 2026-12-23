// The live caption conversation between the two browsers of a call, over the call's Socket.IO connection.
//
//   SPEAKER side  (createCaptionSender):   my recognizer's partials and finals -> `caption` events to the other person, already translated
//                                          into the languages the other person needs (tr: { en: "...", de: "..." }).
//   LISTENER side (createLangAnnouncer):   "I now read <lang>" -> `lang-changed`, re-sent whenever the other person (re)joins or the socket
//                                          reconnects, because the server remembers nothing.
//   LISTENER side (createCaptionReceiver): an incoming caption -> subtitle / voice / doctor hint, according to MY language and the
//                                          confidence rules.
//
// Nothing here logs and nothing is stored: captions only pass through.
import { confidenceTier, showLive, speakAloud, showLighter, DEFAULT_THRESHOLDS } from "./confidence.js";
import { languageBase, languageForLocale } from "./languages.js";

export const PARTIAL_INTERVAL_MS = 250;
const HINT_COOLDOWN_MS = 10 * 60 * 1000;

// ------------------------------------------------------------------------------------------------------------------ sending captions
export function createCaptionSender({ send, nowPerf = () => (typeof performance !== "undefined" ? performance.now() : Date.now()), setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id), minPartialIntervalMs = PARTIAL_INTERVAL_MS, prefix = "c" } = {}) {
  let seq = 0;
  let lastPartialAt = -Infinity;
  let lastPartialKey = "";
  let pending = null; // the newest partial that arrived too soon
  let timer = null;

  const idFor = () => `${prefix}-${seq}`;
  const keyOf = (p) => `${p.text}\u0001${JSON.stringify(p.tr || {})}`;

  function emitPartial(p) {
    const key = keyOf(p);
    if (key === lastPartialKey) return;
    lastPartialKey = key;
    lastPartialAt = nowPerf();
    send({ id: idFor(), final: false, text: p.text, srcLang: p.srcLang || "", conf: null, tr: p.tr || {} });
  }

  return {
    // Growing text of the sentence being spoken. Sent at most ~4 times a second; only the newest waiting one is kept.
    partial(p) {
      if (!p || !p.text) return;
      const wait = lastPartialAt + minPartialIntervalMs - nowPerf();
      if (wait <= 0 && timer === null) { emitPartial(p); return; }
      pending = p;
      if (timer === null) timer = setTimer(() => { timer = null; const next = pending; pending = null; if (next) emitPartial(next); }, Math.max(1, wait));
    },
    // The finished sentence: always sent, and it ends the sentence id.
    // reservedId: the id reserve() gave this sentence (it waited for a second opinion, TRANSCRIPT_SECOND_OPINION); the sentence ids of what
    // is being said now are then left alone.
    final(f, reservedId = null) {
      if (typeof reservedId === "string" && reservedId) {
        if (!f || !f.text) return null;
        send({ id: reservedId, final: true, text: f.text, srcLang: f.srcLang || "", conf: typeof f.confidence === "number" ? f.confidence : null, tr: f.tr || {}, ...(f.chk === true ? { chk: true, ...(f.cw === "lang" ? { cw: "lang" } : {}) } : {}) });
        return reservedId;
      }
      clearTimer(timer); timer = null; pending = null;
      if (!f || !f.text) return null;
      const id = idFor();
      send({ id, final: true, text: f.text, srcLang: f.srcLang || "", conf: typeof f.confidence === "number" ? f.confidence : null, tr: f.tr || {}, ...(f.chk === true ? { chk: true, ...(f.cw === "lang" ? { cw: "lang" } : {}) } : {}) });
      seq += 1;
      lastPartialKey = "";
      lastPartialAt = -Infinity;
      return id;
    },
    // TRANSCRIPT_SECOND_OPINION: this finished sentence will be sent a little later (final(f, id)); the next sentence gets a new id now.
    reserve() {
      clearTimer(timer); timer = null; pending = null;
      const id = idFor();
      seq += 1;
      lastPartialKey = "";
      lastPartialAt = -Infinity;
      return id;
    },
    // TRANSCRIPT_TARGET_CHECK: the same finished sentence again, with the translation it lacked. Its own id (the first copy's + "-r"),
    // `re` = the first copy's id; the sentence ids of what is being said now are left alone.
    retranslated(f, originalId) {
      if (!f || !f.text || typeof originalId !== "string") return null;
      const id = `${originalId}-r`.slice(0, 64);
      send({ id, final: true, text: f.text, srcLang: f.srcLang || "", conf: typeof f.confidence === "number" ? f.confidence : null, tr: f.tr || {}, ...(f.chk === true ? { chk: true, ...(f.cw === "lang" ? { cw: "lang" } : {}) } : {}), re: originalId });
      return id;
    },
    // The id the NEXT final will carry (the saved line uses it too, so the other side can match a backfilled line).
    nextId: () => idFor(),
    // A new sentence started without a final (the recognizer was restarted): move on to a fresh id.
    abandon() { clearTimer(timer); timer = null; pending = null; seq += 1; lastPartialKey = ""; },
    stop() { clearTimer(timer); timer = null; pending = null; },
  };
}

// ------------------------------------------------------------------------------------------------------------------ announcing my language
export function createLangAnnouncer({ send } = {}) {
  let last = null;
  return {
    announce(lang) { last = lang; send({ lang }); },
    // The other person just joined, or my socket reconnected: they cannot know my language unless I say it again.
    resend() { if (last !== null) send({ lang: last }); },
    current: () => last,
  };
}

// ------------------------------------------------------------------------------------------------------------------ announcing MY recognizer's health
// ok | no_match | stalled | backgrounded | interrupted | down. Sent only when it changes, and again when the other person (re)joins, so
// the listener's device can give the real voice back at once instead of waiting for its own 8-second rule.
export function createStatusAnnouncer({ send } = {}) {
  let last = "ok";
  return {
    // force: send even if unchanged (every "no_match" is an event of its own)
    set(status, { force = false } = {}) { if (!force && status === last) return; last = status; send({ status }); },
    resend() { if (last !== "ok") send({ status: last }); },
    // The "I am alive" signal: the current status again, every few seconds (the listener unmutes the real voice if nothing arrives).
    heartbeat() { send({ status: last }); },
    current: () => last,
  };
}

// ------------------------------------------------------------------------------------------------------------------ receiving captions
// Matches a translation key from the speaker ("de", "zh-hans", "fr-ca") with my language code ("de", "zh-Hans", "fr-ca").
const sameCode = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
const translationFor = (tr, lang) => {
  if (!tr || typeof tr !== "object") return "";
  const key = Object.keys(tr).find((k) => sameCode(k, lang));
  return key ? String(tr[key] || "") : "";
};

export function createCaptionReceiver({
  role, // "doctor" | "patient": only a doctor gets the language hint
  getMyLang, // () => "none" | language code (what I read / hear)
  getMyBaseLanguage = () => "", // my own language for the hint when I read "none" (e.g. from my browser): "en"
  getThresholds = () => DEFAULT_THRESHOLDS,
  isVoiceOn = () => true,
  onTranscript = () => {}, // every caption, for the live transcript panel
  onSubtitle = () => {},
  onVoice = () => {},
  onHint = () => {},
  onUnspoken = () => {}, // a finished sentence of the other person that will NOT be spoken here (unclear, or no translation for me)
  onTrace = () => {}, // diagnostics only, never any text: ({ id, final, from, srcLang, tier, myLang, targets, outcome })
  // TRANSCRIPT_DOSE_SAFETY: (entry, textForMe, myLang) => true when this finished sentence about medicine is doubtful here. A doubtful
  // sentence (or one the speaker's side already marked chk) is shown with "check" and never spoken.
  checkLine = () => false,
  // A finished sentence of the other person that is NOT spoken here although I read a language, and why (counted in the health line):
  // "unclear" (too unsure), "no_translation" (none for my language), "check" (dose / Hinglish check), "voice_off" (my voice is off),
  // "wrong_language" (TRANSCRIPT_WRONG_LANGUAGE_CHECK)
  onNotSpoken = () => {},
  // TRANSCRIPT_WRONG_LANGUAGE_CHECK: a finished sentence "in my own language" that the recognizer was unsure of (low) may be another
  // language forced into mine: shown with "check" and never spoken (reason "wrong_language"), like one the speaker's side marked cw "lang".
  checkSameLanguageLow = false,
  now = () => Date.now(),
} = {}) {
  const hintShownAt = new Map(); // language base -> time

  return {
    handle(caption) {
      if (!caption || typeof caption.text !== "string") return;
      const tier = confidenceTier(typeof caption.conf === "number" ? caption.conf : null, getThresholds());
      const myLangNow = getMyLang();
      const sameLangNow = Boolean(caption.srcLang) && Boolean(myLangNow) && myLangNow !== "none" && languageBase(caption.srcLang) === languageBase(myLangNow);
      const textForMe = !myLangNow || myLangNow === "none" ? "" : translationFor(caption.tr, myLangNow) || (sameLangNow ? caption.text : "");
      let check = caption.chk === true;
      let wrongLanguage = check && caption.cw === "lang";
      if (!check && caption.final && checkSameLanguageLow && sameLangNow && tier === "low") { check = true; wrongLanguage = true; }
      if (!check && caption.final) { try { check = Boolean(checkLine({ text: caption.text, conf: typeof caption.conf === "number" ? caption.conf : null, srcLang: caption.srcLang || "" }, textForMe, myLangNow)); } catch { check = true; } }
      const entry = { id: caption.id, from: caption.from, final: Boolean(caption.final), text: caption.text, tr: caption.tr || {}, srcLang: caption.srcLang || "", conf: typeof caption.conf === "number" ? caption.conf : null, tier, check, at: caption.at, ...(typeof caption.re === "string" && caption.re ? { re: caption.re } : {}) };
      onTranscript(entry);

      const myLang = getMyLang();
      const trace = (outcome) => onTrace({ id: entry.id, final: entry.final, from: entry.from, srcLang: entry.srcLang, tier, myLang, targets: Object.keys(entry.tr), outcome, at: entry.at });

      // The doctor's hint: the patient speaks a language other than the doctor's, and the doctor has translation off ("Real voice").
      if (role === "doctor" && caption.from === "patient" && entry.final && tier !== "unclear" && (myLang === "none" || !myLang)) {
        const spoken = languageBase(entry.srcLang);
        const mine = languageBase(getMyBaseLanguage());
        const last = hintShownAt.get(spoken);
        if (spoken && mine && spoken !== mine && (last === undefined || now() - last > HINT_COOLDOWN_MS)) {
          hintShownAt.set(spoken, now());
          const language = languageForLocale(entry.srcLang);
          onHint({ srcLang: entry.srcLang, code: language ? language.code : spoken, name: language ? language.name : entry.srcLang });
        }
      }

      if (!myLang || myLang === "none") { trace("no_language_picked"); return; } // Real voice: no subtitles, no translated voice
      // The speaker did not need to pick a language: when they spoke MY language, their own words are the text (no translation, not "unclear").
      const sameLanguage = Boolean(entry.srcLang) && languageBase(entry.srcLang) === languageBase(myLang);
      const text = translationFor(entry.tr, myLang) || (sameLanguage ? entry.text : "");
      if (!text || !showLive(tier)) { // unclear (or no translation): never spoken. The text, if any, is shown lightly marked "unclear".
        if (entry.final) { onUnspoken(entry); onNotSpoken(!showLive(tier) ? "unclear" : "no_translation", entry); }
        const shown = text || entry.text;
        if (entry.final && !showLive(tier) && shown) onSubtitle({ id: entry.id, text: shown, original: entry.text, translated: Boolean(text) && !sameLanguage, final: true, lighter: true, unclear: true, from: entry.from });
        trace(!text ? "no_translation_for_my_language" : "unclear_shown_marked_not_spoken");
        return;
      }
      if (check && entry.final) { // a doubtful sentence about medicine: shown with "check", never spoken
        onUnspoken(entry);
        onNotSpoken(wrongLanguage ? "wrong_language" : "check", entry);
        onSubtitle({ id: entry.id, text, original: entry.text, translated: !sameLanguage, final: true, lighter: false, check: true, from: entry.from });
        trace("check_shown_not_spoken");
        return;
      }
      trace(sameLanguage ? "subtitle_same_language" : "subtitle");
      // original = what the speaker said, translated = the text above is a machine translation of it (not their own words in my language)
      onSubtitle({ id: entry.id, text, original: entry.text, translated: !sameLanguage, final: entry.final, lighter: showLighter(tier), from: entry.from });
      if (entry.final && speakAloud(tier) && isVoiceOn()) { // also a sentence already in my language: the AI voice speaks the original text, so there is ONE voice
        onVoice({ id: entry.id, text, lang: myLang });
      } else if (entry.final) onNotSpoken(!speakAloud(tier) ? "unclear" : "voice_off", entry);
    },
  };
}
