import { speakPhrase } from "../pages/admin/livechat/voiceAlerts";

// Speaks when no other tab of this browser is speaking one of these alerts. A tab that is busy makes this one wait. Works
// like speakPhrase: false when it cannot speak, and `onEnd` once at the end. `still` is asked again after the wait.
const LOCK = "hc-spoken-alert";
const MAX_MS = 6000; // the browser did not say that it ended

export function speakAlone(text, { onEnd = () => {}, still = () => true } = {}, { locks = globalThis.navigator?.locks, speak = speakPhrase } = {}) {
  if (!locks?.request) return speak(text, { onEnd });
  const say = () => new Promise((done) => {
    if (!still() || speak(text, { onEnd: done }) === false) done();
    else setTimeout(done, MAX_MS);
  });
  locks.request(LOCK, say).catch(() => {}).then(onEnd);
  return true;
}
