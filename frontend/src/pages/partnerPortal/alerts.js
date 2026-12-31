// News that our server sends to open dashboards (backend: services/partnerPortal/alerts.js). An alert is only
// { type, id, caseId, no }: never a name or anything else about the patient. No React in here.
export const ALERT_EVENT = 'partner-case-alert';
// What the voice says. The message on the screen has the same words after the case number.
export const PHRASES = {
  new: 'New partner case received',
  price: 'A doctor is assigned. Please approve the price',
  doctor: 'A doctor is assigned',
  link: 'The video link is ready',
  call: 'The video call has started',
  finished: 'The case is finished',
};
const PAGE = { partner: '/partner-dashboard/cases/', team: '/admin-dashboard/partner-cases/' };
export const SHOW_MS = 12000;
const MAX_SHOWN = 4, MAX_SEEN = 200;

// After a restart our server starts the alerts with the first request. One question without a login, so it is not activity.
export const askForAlerts = (site = '') => fetch(`${site}/api/partner/alerts`, { credentials: 'omit', cache: 'no-store' }).catch(() => null);

let shown = []; // the messages on the screen, the newest first
const seen = new Set(), screens = new Set(), pages = new Set();
const set = (list) => { shown = list; screens.forEach((f) => f()); };

export const shownAlerts = () => shown;
export const closeAlert = (id) => set(shown.filter((a) => a.id !== id));
export const watchShown = (f) => { screens.add(f); return () => screens.delete(f); };
// For the pages that have to read a case or list again. `f` gets the alert.
export const onAlert = (f) => { pages.add(f); return () => pages.delete(f); };

// Shows one alert. False when it is unknown or was here already.
export function takeAlert(alert, side) {
  const { type, id, caseId, no } = alert || {};
  if (!Object.hasOwn(PHRASES, type) || typeof id !== 'string' || !id || seen.has(id)) return false;
  seen.add(id);
  if (seen.size > MAX_SEEN) seen.delete(seen.values().next().value);
  const words = PHRASES[type];
  set([{ id, text: `${no}: ${words[0].toLowerCase()}${words.slice(1)}`, to: PAGE[side] + encodeURIComponent(caseId) }, ...shown].slice(0, MAX_SHOWN));
  setTimeout(() => closeAlert(id), SHOW_MS);
  pages.forEach((f) => { try { f(alert); } catch { /* the message is shown anyway */ } });
  return true;
}
