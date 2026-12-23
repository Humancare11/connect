// Everything that sits ON the call screen while the live transcript is running:
//   • the "Transcribing" badge (always visible)
//   • the notice "This call is being transcribed." (can be closed; closing it does not stop anything)
//   • the doctor hint, the "speech cannot be transcribed" banner for the doctor, and "Subtitles unavailable, reconnecting…"
//   • the subtitles
// Nothing is drawn unless the engine is running, so with the feature off the call screen is exactly as it was.
import { useMemo, useState } from "react";
import { FiVolume2, FiX } from "react-icons/fi";
import { LANGUAGE_LIST, languageName } from "./languages.js";
import { SPEAKING_TEXT, TRANSLATING_TEXT, TRANSLATION_UNAVAILABLE } from "./realVoiceGuard.js";
import { pausedText, DOSE_CHECK_LABEL, DOSE_CHECK_HELP, DIDNT_CATCH_TEXT, MACHINE_TRANSLATED, CONSENT_DETAIL, CONSENT_OFF, CONSENT_QUESTION, CONSENT_SAVING, CONSENT_WAITING, NOTICE_LINE_1, NOTICE_LINE_2, NOTICE_LINE_3, NOT_UNDERSTOOD_TEXT, HEADPHONES_HINT, QUIET_MIC_HINT, RECONNECTING_TEXT, WRONG_LANGUAGE_HINT, peerUnsupportedNote } from "./uiModel.js";
import "./translation.css";

const SHOWN_PHASES = new Set(["running", "unavailable"]);

export function Subtitles({ subtitle }) {
  if (!subtitle || !subtitle.text) return null;
  // A translated sentence shows what was said (small, on top) and its translation (larger, below) with a small "machine-translated" badge;
  // a sentence in my own language is just the text.
  const showOriginal = Boolean(subtitle.translated && subtitle.original && subtitle.original !== subtitle.text);
  return (
    <div className="hc-tr__subtitles" role="status" aria-live="polite">
      {showOriginal && <p className="hc-tr__subtitle-original" dir="auto">{subtitle.original}</p>}
      <p className={`hc-tr__subtitle ${subtitle.lighter ? "hc-tr__subtitle--lighter" : ""} ${subtitle.final ? "" : "hc-tr__subtitle--partial"}`} dir="auto">
        {subtitle.check && <strong className="hc-tr__check" title={DOSE_CHECK_HELP}>{DOSE_CHECK_LABEL} </strong>}
        {subtitle.unclear && <em className="hc-tr__unclear">(unclear) </em>}{subtitle.text}
      </p>
      {subtitle.translated && <span className="hc-tr__machine">{MACHINE_TRANSLATED}</span>}
    </div>
  );
}

// "Which language will you speak?" - one tap at the start of the call, can be skipped. It decides what MY recognizer listens for; it is
// separate from the language I want to HEAR (the LANGUAGE button). The browser's language is highlighted as the suggestion.
// onUnlock: called inside every tap here, so the browser (iPhone) lets the translated voice play later; onAnswer(code) gets the language.
export function SpeakPrompt({ state, onAnswer, onUnlock = () => {} }) {
  const [other, setOther] = useState(false);
  const options = useMemo(() => LANGUAGE_LIST.filter((l) => l.canTranscribe && l.code !== "hi" && l.code !== "en"), []);
  if (!state || state.speakAsked || state.phase !== "running") return null;
  const suggested = state.speakSuggestion;
  const btn = (code, label) => (
    <button type="button" className={`hc-tr__small-btn ${suggested === code ? "hc-tr__small-btn--primary" : ""}`} onClick={() => { onUnlock(); onAnswer(code); }} aria-pressed={suggested === code}>{label}</button>
  );
  return (
    <div className="hc-tr__hint" role="group" aria-label="Which language will you speak?">
      <span>Which language will you speak?</span>
      <span className="hc-tr__actions">
        {btn("hi", "Hindi")}
        {btn("en", "English")}
        {!other && <button type="button" className="hc-tr__small-btn" onClick={() => { onUnlock(); setOther(true); }}>Other…</button>}
        {other && (
          <select className="hc-tr__small-btn" aria-label="Other language" defaultValue="" onChange={(e) => { if (e.target.value) { onUnlock(); onAnswer(e.target.value); } }}>
            <option value="" disabled>Choose…</option>
            {options.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        )}
        <button type="button" className="hc-tr__small-btn" onClick={() => { onUnlock(); onAnswer("none"); }}>Skip</button>
      </span>
    </div>
  );
}

export function TranscribingBadge() {
  return (
    <span className="hc-tr__badge" role="status" aria-label="This call is being transcribed">
      <span className="hc-tr__badge-dot" aria-hidden="true" />
      Transcribing
    </span>
  );
}

export function TranscribingNotice({ onDismiss }) {
  return (
    <div className="hc-tr__notice" role="region" aria-label="Transcription notice">
      <div className="hc-tr__notice-text">
        <strong>{NOTICE_LINE_1}</strong>
        <span>{NOTICE_LINE_2}</span>
        <span>{NOTICE_LINE_3}</span>
      </div>
      <button type="button" className="hc-tr__close" onClick={onDismiss} aria-label="Close this notice">
        <FiX />
      </button>
    </div>
  );
}

// Translation paused (no token for now, or this app is in the background): the real voice is heard meanwhile.
export function PausedNotice({ paused }) {
  const text = pausedText(paused);
  if (!text) return null;
  return <div className="hc-tr__reconnect" role="status">{text}</div>;
}

export function ReconnectingNotice() {
  return (
    <div className="hc-tr__reconnect" role="status">
      {RECONNECTING_TEXT}
    </div>
  );
}

// Tells the listener what the translated voice is doing, or that they are hearing the original voice because translation cannot deliver.
export function TranslationStatus({ status }) {
  if (status === "unavailable") return <div className="hc-tr__reconnect" role="alert">{TRANSLATION_UNAVAILABLE}</div>;
  if (status === "waiting") return <div className="hc-tr__translating" role="status">{TRANSLATING_TEXT}</div>;
  if (status === "speaking") return <div className="hc-tr__translating" role="status"><FiVolume2 aria-hidden="true" /> {SPEAKING_TEXT}</div>;
  return null;
}

export function DoctorHint({ hint, onTurnOn, onDismiss }) {
  if (!hint) return null;
  return (
    <div className="hc-tr__hint" role="alert">
      <span>Patient is speaking {hint.name}. Turn on translation?</span>
      <span className="hc-tr__actions">
        <button type="button" className="hc-tr__small-btn hc-tr__small-btn--primary" onClick={onTurnOn}>Turn on</button>
        <button type="button" className="hc-tr__small-btn" onClick={onDismiss}>Not now</button>
      </span>
    </div>
  );
}

// The opt-in: the question, the wait for the other person, and the "off" state with a way back. consent = state.consent.
// "Your language" asked together with the question: one choice for speaking and hearing. Required: nothing is preselected unless the
// profile states a language, and Yes stays disabled until one is chosen.
export function SpeakChoice({ chosen, onChoose, onUnlock = () => {} }) {
  const [other, setOther] = useState(false);
  const options = useMemo(() => LANGUAGE_LIST.filter((l) => l.canTranscribe && l.code !== "hi" && l.code !== "en"), []);
  const isOther = chosen && chosen !== "hi" && chosen !== "en";
  const btn = (code, label) => (
    <button type="button" className={`hc-tr__small-btn ${chosen === code ? "hc-tr__small-btn--primary" : ""}`} aria-pressed={chosen === code} onClick={() => { onUnlock(); onChoose(code); }}>{label}</button>
  );
  return (
    <div className="hc-tr__speak-choice" role="group" aria-label="Your language">
      <strong>Your language</strong>
      <span className="hc-tr__actions">
        {btn("hi", "Hindi")}
        {btn("en", "English")}
        {(other || isOther) ? (
          <select className="hc-tr__small-btn" aria-label="Other language" value={isOther ? chosen : ""} onChange={(e) => { if (e.target.value) { onUnlock(); onChoose(e.target.value); } }}>
            <option value="" disabled>Choose…</option>
            {options.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        ) : <button type="button" className="hc-tr__small-btn" onClick={() => setOther(true)}>Other…</button>}
      </span>
    </div>
  );
}

// "You: Hindi · Doctor: English" with a one-tap change. The other person's language is the one they chose in "Your language".
export function LanguageSummary({ state, role, actions }) {
  const [changing, setChanging] = useState(false);
  if (!state || state.phase !== "running") return null;
  const mine = state.speakLang && state.speakLang !== "none" ? languageName(state.speakLang) : "not chosen";
  const peer = state.peerReadLang && state.peerReadLang !== "none" ? languageName(state.peerReadLang) : "not chosen yet";
  const peerRole = role === "doctor" ? "Patient" : "Doctor";
  return (
    <div className="hc-tr__summary" role="status">
      <span>You: <strong>{mine}</strong> · {peerRole}: <strong>{peer}</strong></span>
      <button type="button" className="hc-tr__small-btn" onClick={() => setChanging((v) => !v)} aria-expanded={changing}>{changing ? "Done" : "Change"}</button>
      {changing && <SpeakChoice chosen={state.speakLang} onChoose={(code) => { actions.setMyLanguage(code); setChanging(false); }} onUnlock={actions.unlockAudio} />}
    </div>
  );
}

export function ConsentPanel({ consent, actions, speakLang = "none" }) {
  if (!consent || consent.status === "hidden" || consent.status === "on") return null;
  const { status, note, saving } = consent;
  const chosen = speakLang && speakLang !== "none" ? speakLang : consent.speakDefault || "";
  return (
    <div className="hc-tr__notice hc-tr__consent" role="region" aria-label="Translation and transcript">
      <div className="hc-tr__notice-text">
        {status === "ask" && (
          <>
            <strong>{CONSENT_QUESTION}</strong>
            <span>{CONSENT_DETAIL}</span>
            <SpeakChoice chosen={chosen} onChoose={(code) => actions.setMyLanguage(code)} onUnlock={actions.unlockAudio} />
          </>
        )}
        {status === "waiting" && <strong>{saving ? CONSENT_SAVING : CONSENT_WAITING}</strong>}
        {status === "off" && <><strong>{CONSENT_OFF}</strong>{!chosen && <SpeakChoice chosen={chosen} onChoose={(code) => actions.setMyLanguage(code)} onUnlock={actions.unlockAudio} />}</>}
        {note && <span role="alert">{note}</span>}
      </div>
      <span className="hc-tr__actions">
        {status === "ask" && (
          <>
            <button type="button" className="hc-tr__small-btn hc-tr__small-btn--primary" disabled={saving || !chosen} onClick={() => actions.setConsent("yes")}>Yes</button>
            <button type="button" className="hc-tr__small-btn" disabled={saving} onClick={() => actions.setConsent("no")}>No</button>
          </>
        )}
        {status === "waiting" && !saving && <button type="button" className="hc-tr__small-btn" onClick={() => actions.setConsent("no")}>Cancel</button>}
        {status === "off" && <button type="button" className="hc-tr__small-btn hc-tr__small-btn--primary" disabled={saving || !chosen} onClick={() => actions.setConsent("yes")}>Turn on</button>}
      </span>
    </div>
  );
}

// TRANSCRIPT_MODE=terms: only the small "Transcribing" badge, the live status lines (reconnecting, not understood...) and the subtitles. No question,
// no notice card, no language chips, no "You: ... - Patient: ..." line, no hint asking to turn translation on: consent is in the Terms &
// Agreement, and what a person hears is chosen only with the LANGUAGE button (it is never shown to the other person).
export function TermsOverlay({ state, role }) {
  if (!state || !SHOWN_PHASES.has(state.phase)) return null;
  const banner = peerUnsupportedNote(role, state.peerSpeechLang);
  return (
    <>
      <div className="hc-tr__top">
        <TranscribingBadge />
        {state.reconnecting && !state.translationPaused && <ReconnectingNotice />}
        <PausedNotice paused={state.translationPaused} />
        {state.listenNote === "didnt_catch" && <div className="hc-tr__reconnect" role="alert">{DIDNT_CATCH_TEXT}</div>}
        {state.speakNote === "not_understood" && <div className="hc-tr__reconnect" role="alert">{NOT_UNDERSTOOD_TEXT}</div>}
        {state.headphonesHint && <div className="hc-tr__banner" role="status">{HEADPHONES_HINT}</div>}
        {state.quietMicHint && <div className="hc-tr__banner" role="status">{QUIET_MIC_HINT}</div>}
        <TranslationStatus status={state.translationStatus} />
        {banner && <div className="hc-tr__banner" role="status">{banner}</div>}
      </div>
      <Subtitles subtitle={state.subtitle} />
    </>
  );
}

// state / actions come from useTranscription(); role is "doctor" or "patient".
function ClassicOverlay({ state, actions, role }) {
  const [noticeClosed, setNoticeClosed] = useState(false);
  const consent = state && state.consent;
  if (consent && consent.status !== "on") {
    if (consent.status === "hidden") return null;
    return <div className="hc-tr__top"><ConsentPanel consent={consent} actions={actions} speakLang={state.speakLang} /></div>;
  }
  if (!state || !SHOWN_PHASES.has(state.phase)) return null;

  const banner = peerUnsupportedNote(role, state.peerSpeechLang);
  const turnOn = () => {
    actions.unlockAudio(); // inside the tap
    // my own language, as I chose it (never a guess from the browser); without one the hint is only closed
    if (state.speakLang && state.speakLang !== "none") actions.setMyLanguage(state.speakLang);
    actions.dismissHint();
  };

  return (
    <>
      <div className="hc-tr__top">
        <TranscribingBadge />
        {consent && <button type="button" className="hc-tr__small-btn" onClick={() => actions.setConsent("no")}>Turn off</button>}
        {!noticeClosed && <TranscribingNotice onDismiss={() => setNoticeClosed(true)} />}
        {state.reconnecting && !state.translationPaused && <ReconnectingNotice />}
        <PausedNotice paused={state.translationPaused} />
        {state.listenNote === "didnt_catch" && <div className="hc-tr__reconnect" role="alert">{DIDNT_CATCH_TEXT}</div>}
        {state.speakNote === "not_understood" && <div className="hc-tr__reconnect" role="alert">{NOT_UNDERSTOOD_TEXT}</div>}
        {state.fellBackToDetection && state.readLang !== "none" && <div className="hc-tr__banner" role="status">{WRONG_LANGUAGE_HINT}</div>}
        {state.headphonesHint && <div className="hc-tr__banner" role="status">{HEADPHONES_HINT}</div>}
        {state.quietMicHint && <div className="hc-tr__banner" role="status">{QUIET_MIC_HINT}</div>}
        <LanguageSummary state={state} role={role} actions={actions} />
        <TranslationStatus status={state.translationStatus} />
        {banner && <div className="hc-tr__banner" role="status">{banner}</div>}
        <SpeakPrompt state={state} onAnswer={(code) => actions.setSpeakLanguage(code)} onUnlock={actions.unlockAudio} />
        <DoctorHint hint={role === "doctor" ? state.hint : null} onTurnOn={turnOn} onDismiss={actions.dismissHint} />
      </div>
      <Subtitles subtitle={state.subtitle} />
    </>
  );
}

// The mode decides which screen (a component of its own each, so neither has conditional hooks).
export default function TranscriptionOverlay({ state, actions, role }) {
  return state && state.terms ? <TermsOverlay state={state} role={role} /> : <ClassicOverlay state={state} actions={actions} role={role} />;
}
