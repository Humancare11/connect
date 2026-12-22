// "Only one voice is ever heard": while translation is on and the other person speaks a different language, their REAL voice is muted
// on this device and only the translated voice plays. Only the LISTENER's choice decides whether translation is on: the speaker does not
// have to pick anything. What the speaker speaks is the language their recognizer detected in their latest sentence (peerSpeechLang);
// the same language as mine = real voice, a different one = real voice muted, translated voice only. The patient-safety rule behind it: whenever translation cannot deliver, the real
// voice is UNMUTED again at once, so the doctor never misses what the patient says.
//
// Three small parts, all plain JavaScript (tested without a browser):
//   evaluateGuard   decides: mute or not, and why not.
//   createElementMuter   sets element.muted (NOT the WebRTC track, and not volume: an iPhone ignores volume but respects muted) and puts the
//                        element back exactly as it found it.
//   createLevelMeter   how loud the other person's stream is right now, to know they are speaking (null = cannot be measured).
import { NONE, getLanguage, voiceForLanguage } from "./languages.js";

export const TICK_MS = 500;
export const HEARTBEAT_MS = 3500; // the speaker's device says "I am alive" this often while its recognizer runs
export const PEER_SILENCE_MS = 6000; // no heartbeat, caption or status for this long while the call is connected: translation is not arriving
export const STALL_MS = 8000; // the other person is speaking and nothing at all has arrived for this long
export const SPEECH_LEVEL = 0.02; // RMS of the other person's stream that counts as "speaking"
export const QUIET_GAP_MS = 1500; // this much quiet ends "a stretch of speech"
export const WAITING_HOLD_MS = 4000; // "Translating…" stays this long after the last speech, until the translated voice starts
export const UNCLEAR_HOLD_MS = 6000; // real voice stays on this long after a sentence that could not be spoken
export const VOICE_FAIL_HOLD_MS = 15000; // after the translated voice failed to play
// TRANSCRIPT_STEADY_REAL_VOICE: the real voice comes back less often, never later than it must.
export const REAL_VOICE_GRACE_MS = 3000; // short trouble: the real voice comes back only if the trouble lasts this long
export const VOICE_FAIL_REAL_MS = 5000; // after one failed voice item: the real voice until the next translated voice starts, at most this long
// Reasons that give the real voice back AT ONCE (no 3 s wait): the sound itself cannot play, the other person is in the background (their
// device says so: nothing will be translated), or a voice item failed (that sentence is already lost; hear what follows).
export const NO_GRACE_REASONS = new Set(["audio_blocked", "peer_backgrounded", "voice_failed"]);
// Every reason the real voice can come back for -> its counter in the health line ([tr-health] rv...).
export const REAL_VOICE_REASON_KEYS = {
  echo_breaker: "rvEcho", no_voice_for_my_language: "rvNoVoice", engine_unavailable: "rvEngine", paused_retrying: "rvToken", token_failed: "rvToken",
  paused_background: "rvBg", reconnecting: "rvRec", audio_blocked: "rvAudio", voice_failed: "rvVoice", peer_down: "rvPDown", peer_stalled: "rvPStall",
  peer_backgrounded: "rvPBg", peer_interrupted: "rvPInt", peer_silent: "rvPSilent",
};
export const REAL_VOICE_KEYS = [...new Set(Object.values(REAL_VOICE_REASON_KEYS)), "rvOther"];
export const REAL_VOICE_LAST = ["none", ...Object.keys(REAL_VOICE_REASON_KEYS), "other"];

export const TRANSLATION_UNAVAILABLE = "Translation unavailable - you are hearing the original voice";
export const TRANSLATING_TEXT = "Translating…";
export const SPEAKING_TEXT = "Speaking the translation";

// STRICT: one voice, always. As soon as the listener picked a language, the other person's REAL voice is muted on this device and only the
// AI voice (translated, or the speaker's own words when they already speak the listener's language) is heard. No per-sentence unmute, no
// "unclear sentence" unmute, no 8-second rule. The real voice comes back ONLY on a hard failure where translation is truly not working:
// the echo breaker, no voice for the listener's language, the engine / Azure / token down or reconnecting, audio blocked, the translated
// voice failing to play, or the other person's recognizer reporting down / stalled / backgrounded / interrupted. It is muted again the
// moment that is over.
//
// peerStatus: what the other person's recognizer reported (ok | stalled | backgrounded | interrupted | down).
// i: { readLang, voiceEnabled, breakerTripped, phase, recognizerStatus, reconnecting, tokenFailed, paused, audioState, voiceFailed, peerStatus, peerSilent,
//      ignoreOwnRecognizer }
//   ignoreOwnRecognizer (TRANSCRIPT_STEADY_REAL_VOICE): MY recognizer reconnecting is not a reason: it handles my speech, not what I hear
//   paused: "retrying" (no token for now, trying again) | "background" (this app is in the background) | null
//   peerSilent  the call is connected but nothing at all (no heartbeat, no caption, no status) came from the other person for PEER_SILENCE_MS
// -> { expected, mute, reason, showMessage }
//   expected   translation is supposed to be doing the talking (the listener picked a language, and keeps the translated voice on)
//   mute       the other person's real voice should be muted
//   reason     why it is NOT muted although it was expected (null when muted or not expected)
//   showMessage  show "Translation unavailable - you are hearing the original voice"
export function evaluateGuard(i) {
  const mine = i.readLang;
  const picked = Boolean(mine && mine !== NONE && getLanguage(mine));
  if (!picked) return { expected: false, mute: false, reason: null, showMessage: false }; // Real voice (no translation)
  // The person switched the translated voice off themselves: they chose the real voice. Not a fault, no message.
  if (!i.voiceEnabled && !i.breakerTripped) return { expected: false, mute: false, reason: null, showMessage: false };

  const fail = (reason) => ({ expected: true, mute: false, reason, showMessage: true });
  if (i.breakerTripped) return fail("echo_breaker");
  if (!voiceForLanguage(mine)) return fail("no_voice_for_my_language");
  if (i.phase !== "running") return fail("engine_unavailable");
  if (i.paused) return fail("paused_" + i.paused); // said first: it is the reason the recognizer is reconnecting, and the message shown
  if (!i.ignoreOwnRecognizer && (i.reconnecting || i.recognizerStatus === "unavailable" || i.recognizerStatus === "reconnecting")) return fail("reconnecting");
  if (i.tokenFailed) return fail("token_failed");
  if (i.audioState !== "running") return fail("audio_blocked");
  if (i.voiceFailed) return fail("voice_failed");
  if (i.peerStatus && i.peerStatus !== "ok") return fail("peer_" + i.peerStatus);
  if (i.peerSilent) return fail("peer_silent");
  return { expected: true, mute: true, reason: null, showMessage: false };
}

// ---- the audio elements --------------------------------------------------------------------------------------------------------
export function createElementMuter({ getElements }) {
  const saved = new Map(); // element -> its own `muted` before we touched it
  return {
    apply(mute) {
      if (mute) {
        for (const el of getElements() || []) {
          if (!el) continue;
          try {
            if (!saved.has(el)) saved.set(el, Boolean(el.muted));
            el.muted = true;
          } catch { /* an element that cannot be muted keeps playing: the safe side */ }
        }
      } else {
        for (const [el, was] of saved) { try { el.muted = was; } catch { /* ignore */ } }
        saved.clear();
      }
    },
    isMuting: () => saved.size > 0,
  };
}

// ---- how loud is the other person ---------------------------------------------------------------------------------------------
// Taps the playing remote stream with an analyser that goes nowhere (nothing is routed to the speakers through Web Audio, so playback
// is untouched). Returns an RMS 0..1, or null when it cannot be measured: the guard then never mutes.
export function createLevelMeter({ getContext, getElements }) {
  let node = null;
  let analyser = null;
  let stream = null;
  let buf = null;
  return {
    level() {
      try {
        const ctx = getContext();
        if (!ctx || !ctx.createAnalyser || !ctx.createMediaStreamSource) return null;
        const el = (getElements() || []).find((e) => e && e.srcObject);
        const s = el && el.srcObject;
        if (!s || !s.getAudioTracks || s.getAudioTracks().length === 0) return null;
        if (s !== stream) {
          try { if (node) node.disconnect(); } catch { /* ignore */ }
          node = ctx.createMediaStreamSource(s);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          node.connect(analyser);
          buf = new Float32Array(analyser.fftSize);
          stream = s;
        }
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let k = 0; k < buf.length; k++) sum += buf[k] * buf[k];
        return Math.sqrt(sum / buf.length);
      } catch { return null; }
    },
    release() { try { if (node) node.disconnect(); } catch { /* ignore */ } node = null; analyser = null; stream = null; },
  };
}
