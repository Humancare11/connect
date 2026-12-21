// React wrapper around the engine. Deliberately thin: all the behaviour is in engine.js, which is tested without React.
//
// With the feature OFF (`active` false) this hook creates nothing, loads nothing, subscribes to nothing and returns a fixed "off" state
// and no-op actions: a call screen that uses it behaves exactly as before.
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { createTranscriptionEngine } from "./engine.js";
import { createConsentController } from "./consentController.js";
import { loadSpeechSdk } from "./loadSpeechSdk.js";
import { profileSpeakLanguage } from "./candidates.js";
import { canTranscribeLanguage } from "./languages.js";

export const OFF_STATE = Object.freeze({
  phase: "off",
  recognizerStatus: "idle",
  reconnecting: false,
  readLang: "none",
  speakLang: "none",
  speakAsked: true, // (the feature is off: nothing is asked)
  speakSuggestion: "",
  lockedLang: "",
  subtitlesEnabled: true,
  voiceEnabled: true,
  voiceBreakerTripped: false,
  peerReadLang: "none",
  peerSpeechLang: "",
  muted: false,
  subtitle: null,
  hint: null,
  transcript: Object.freeze([]),
  unsupportedSpeech: false,
  fellBackToDetection: false,
  notice: "idle",
  realVoiceMuted: false,
  translationStatus: "off",
  fallbackReason: null,
  listenNote: null, // "didnt_catch": a sentence of the other person was too unclear to translate
  speakNote: null, // "not_understood": my own speech was not understood
});

const noop = () => {};
export const OFF_ACTIONS = Object.freeze({
  start: noop, stop: noop, setConsent: noop, unlockAudio: noop, setReadLanguage: noop, setSpeakLanguage: noop, setMyLanguage: noop, setSubtitlesEnabled: noop, setVoiceEnabled: noop, setMuted: noop,
  swapMicStream: noop, setCallConnected: noop, dismissHint: noop, onPeerJoined: noop, onSocketReconnected: noop, onRoomJoined: noop,
});

const offSubscribe = () => noop;
const offSnapshot = () => OFF_STATE;

// params: { active, role, appointmentId, config, http, socket, getLocalStream, getRemoteElements, browserLanguages, profileCountry }
// The call screen uses the two hooks below separately: useTranscriptionEngine() in the page (it does NOT subscribe to the engine's
// state, so the page does not render again for every caption), and useTranscriptionState() in the small components that show it.
// useTranscription() is both in one, for places that have no such split (the browser test page).
export function useTranscription(params) {
  const handle = useTranscriptionEngine(params);
  const state = useTranscriptionState(handle);
  return { active: handle.active, state, actions: handle.actions };
}

// Returns { active, actions, subscribe, getState }. Call actions.start() once the call is connected and the local microphone exists.
export function useTranscriptionEngine(params) {
  const { active, role, appointmentId, config, http, socket, getLocalStream, getRemoteElements, browserLanguages, profileCountry, profileLanguage } = params || {};
  const timeZone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } })();
  // Creating an engine only builds objects: no network, no timers, no listeners until start() is called. So it is safe to create it
  // while rendering, and the effect below only has to stop it when the call screen goes away.
  const engine = useMemo(() => {
    if (!active || !appointmentId || !socket || !http) return null;
    const newAudioContext = () => new (window.AudioContext || window.webkitAudioContext)();
    const build = ({ createAudioContext = newAudioContext } = {}) => createTranscriptionEngine({
      role,
      appointmentId,
      config,
      http,
      socket,
      loadSdk: loadSpeechSdk,
      createAudioContext,
      getLocalStream,
      getRemoteElements,
      browserLanguages: browserLanguages || (typeof navigator !== "undefined" ? navigator.languages || [navigator.language] : []),
      profileCountry,
      // the device's time zone: Asia/Kolkata means an Indian speaker, so English is listened for as en-IN (doctors have no country on the profile)
      timeZone,
    });
    // consent mode (the server's default): there is no engine until both people have said yes, and it is rebuilt each time they do
    if (config && config.mode === "consent") {
      return createConsentController({ createEngine: build, createAudioContext: newAudioContext, socket, http, appointmentId, idleState: OFF_STATE, defaultSpeakLang: profileSpeakLanguage(profileLanguage, canTranscribeLanguage) });
    }
    // "terms" (consent is in the Terms & Agreement) and "notice": no consent controller. The engine is the transcript: it starts when the call
    // screen starts it (the call is connected) and records from then on.
    return build();
    // The engine belongs to one call and one person; a changed config object alone must not replace it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, appointmentId, role, socket, http]);

  useEffect(() => {
    if (!engine) return undefined;
    return () => { engine.stop(); }; // sends whatever transcript is left and releases everything (a no-op if it never started)
  }, [engine]);

  // The tab is closing or the app is switched away: React does not unmount the page then, so the last lines would never be sent.
  useEffect(() => {
    if (!engine || typeof window === "undefined") return undefined;
    const leave = () => { try { engine.flushOnLeave(); } catch { /* never into the call */ } };
    const onVisibility = () => { if (document.visibilityState === "hidden") leave(); };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [engine]);

  const actions = useMemo(
    () => (engine
      ? {
          start: () => engine.start(),
          stop: () => engine.stop(),
          setConsent: (answer) => engine.setConsent && engine.setConsent(answer),
          unlockAudio: () => engine.unlockAudio(),
          setReadLanguage: (code) => engine.setReadLanguage(code),
          setSpeakLanguage: (code) => engine.setSpeakLanguage(code),
          setMyLanguage: (code) => engine.setMyLanguage(code),
          setSubtitlesEnabled: (on) => engine.setSubtitlesEnabled(on),
          setVoiceEnabled: (on) => engine.setVoiceEnabled(on),
          setMuted: (on) => engine.setMuted(on),
          swapMicStream: (stream) => engine.swapMicStream(stream),
          setCallConnected: (on) => engine.setCallConnected(on),
          dismissHint: () => engine.dismissHint(),
          onPeerJoined: () => engine.onPeerJoined(),
          onSocketReconnected: () => engine.onSocketReconnected(),
          onRoomJoined: () => { if (engine.onRoomJoined) engine.onRoomJoined(); },
        }
      : OFF_ACTIONS),
    [engine],
  );

  return {
    active: Boolean(engine),
    actions,
    subscribe: engine ? engine.subscribe : offSubscribe,
    getState: engine ? engine.getState : offSnapshot,
  };
}

// The engine's state, for the component that shows it: only that component renders again when the state changes.
export function useTranscriptionState(handle) {
  return useSyncExternalStore(handle.subscribe, handle.getState, offSnapshot);
}
