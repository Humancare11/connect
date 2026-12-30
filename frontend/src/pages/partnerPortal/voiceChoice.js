// The partner's voice button: on, unless this browser says off. The name starts with "hp-seen-" because a logout keeps only
// those (KEEP_PREFIX in utils/session.js).
const KEY = 'hp-seen-voice';
let blocked = null; // the choice for this visit, when the browser does not let us save it
const watchers = new Set();
const tellAll = () => watchers.forEach((f) => f());

export function voiceOn() {
  if (blocked !== null) return blocked;
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setVoice(on) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); blocked = null; } catch { blocked = on; }
  // Stops what is being said now. The messages on the screen stay.
  if (!on) try { window.speechSynthesis?.cancel(); } catch { /* nothing to stop */ }
  tellAll();
}
export function watchVoice(f) {
  watchers.add(f);
  window.addEventListener('storage', f); // changed in another tab
  return () => { watchers.delete(f); window.removeEventListener('storage', f); };
}
