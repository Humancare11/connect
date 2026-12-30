// Countries, states, cities, phone numbers and clocks. Country names come from the browser, states from states.js, cities from public/places.
import { STATE_ZONES, STATES } from './states.js';
const CODES = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW'.split(' ');
const names = new Intl.DisplayNames(['en'], { type: 'region' });
const EASY = { AE: 'UAE', US: 'USA', GB: 'United Kingdom', CZ: 'Czechia', HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar', PS: 'Palestine', CI: 'Ivory Coast' };
export const COUNTRIES = CODES.map((code) => ({ code, name: EASY[code] || names.of(code) })).sort((a, b) => a.name.localeCompare(b.name));
export const countryName = (code) => COUNTRIES.find((c) => c.code === code)?.name || '';
const join = (...l) => l.filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
export const townOf = (p) => p.city || p.state || ''; // a video visit has a state but no city
export const placeText = (p) => join(townOf(p), p.code ? countryName(p.code) || p.country : p.country);
export const placeFull = (p) => join(p.city, p.state, p.code ? countryName(p.code) || p.country : p.country);

// States. A country without states (Singapore, Malta) gives an empty list and the form does not ask.
export const statesOf = (code) => (STATES[code] ? STATES[code].split('|') : []);
export const stateWord = (code) => ({ US: 'State', IN: 'State', AU: 'State', BR: 'State', MX: 'State', MY: 'State', NG: 'State', DE: 'State', AT: 'State', CA: 'Province', CN: 'Province', TH: 'Province', ID: 'Province', TR: 'Province', ES: 'Region', IT: 'Region', FR: 'Region', NL: 'Province', ZA: 'Province', PK: 'Province', AR: 'Province', VN: 'Province', LK: 'Province', AE: 'Emirate', JP: 'Prefecture', CH: 'Canton' })[code] || 'State or region';
// Cities, one small file per first letter of the country code. Loaded only when a country is chosen.
const files = {};
export const loadCities = (code) => { const k = code[0]; files[k] ??= fetch(`/places/${k}.json`).then((r) => { if (!r.ok) throw new Error('no list'); return r.json(); }).catch(() => { delete files[k]; return {}; }); return files[k].then((f) => f[code] || {}); };
// Phone numbers. `list` is the country list of the phone box: [{ code, dial }].
const FIRST = { 1: 'US', 7: 'RU', 39: 'IT', 44: 'GB', 47: 'NO', 61: 'AU', 212: 'MA', 262: 'RE', 290: 'SH', 358: 'FI', 590: 'GP', 599: 'CW' }; // codes that several countries share
// "+49 151 000" -> { dial: 'DE', prefix: '49', phone: '151000' }, or null without a country code. `now` keeps Canada chosen when the code is +1.
export function splitPhone(text, now, list) {
  const t = String(text || '').trim().replace(/^00/, '+'), digits = t.replace(/\D/g, '');
  if (!t.startsWith('+')) return null;
  const chosen = list.find((c) => c.code === now && digits.startsWith(c.dial));
  const size = Math.max(0, ...list.filter((c) => digits.startsWith(c.dial)).map((c) => c.dial.length)), same = list.filter((c) => c.dial === digits.slice(0, size));
  const c = chosen || same.find((x) => x.code === FIRST[x.dial]) || same[0];
  return c ? { dial: c.code, prefix: c.dial, phone: digits.slice(c.dial.length) } : null;
}
// The 0 in front of a number inside a country is not used from abroad, except in a few countries such as Italy.
// Only a code and no number is no phone.
export const joinPhone = (f) => { const n = f.phone.replace(/\D/g, ''); return n && `+${f.prefix} ${['IT', 'SM', 'VA', 'CG', 'GA', 'CI'].includes(f.dial) ? n : n.replace(/^0+/, '')}`; };
const dtf = {};
const parts = (ts, zone) => {
  dtf[zone] ??= new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return Object.fromEntries(dtf[zone].formatToParts(new Date(ts)).map((p) => [p.type, p.value]));
};
export const dayIn = (ts, zone) => { const p = parts(ts, zone); return `${p.year}-${p.month}-${p.day}`; };
export const timeIn = (ts, zone) => { const p = parts(ts, zone); return `${p.hour}:${p.minute}`; };
export const hourIn = (ts, zone) => { const [h, m] = timeIn(ts, zone).split(':').map(Number); return h + m / 60; };
const offset = (ts, zone) => { const p = parts(ts, zone); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(ts / 6e4) * 6e4; };
// "2026-12-30", "16:00" on the patient's clock -> the exact moment
export const moment = (day, time, zone) => { const guess = Date.parse(`${day}T${time}:00Z`); const once = guess - offset(guess, zone); return guess - offset(once, zone); };
export const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

// The clocks used in a country now. One for India, several for the USA.
export function zonesIn(code) {
  let list = [];
  try { const l = new Intl.Locale('und-' + code); list = l.getTimeZones?.() || l.timeZones || []; } catch { /* older browser */ }
  list = [zoneFor(code), ...Object.keys(STATE_ZONES[code] || {}), ...list]; // well known cities first: New York, not Detroit
  const seen = new Set();
  return list.filter((z) => { const o = offset(Date.now(), z); return seen.has(o) ? false : seen.add(o); });
}
export function zoneFor(code, state = '', city = '') {
  const own = Object.entries(STATE_ZONES[code] || {}).find(([, l]) => l.split('|').includes(state)); if (own) return own[0];
  let all = [];
  try { const l = new Intl.Locale('und-' + code); all = l.getTimeZones?.() || l.timeZones || []; } catch { /* older browser */ }
  const key = city.toLowerCase().replace(/\s+/g, '_');
  return all.find((z) => key && z.toLowerCase().endsWith('/' + key)) || { US: 'America/New_York', CA: 'America/Toronto', AU: 'Australia/Sydney', BR: 'America/Sao_Paulo', MX: 'America/Mexico_City', RU: 'Europe/Moscow', ES: 'Europe/Madrid', PT: 'Europe/Lisbon', ID: 'Asia/Jakarta' }[code] || all[0] || myZone();
}
export const zoneCity = (z) => z.split('/').pop().replace(/_/g, ' ');

const NB = '\u00a0';
export const clock = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${NB}${h < 12 ? 'am' : 'pm'}`; };
const say = (day, o) => new Date(day + 'T12:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
export const dateText = (day) => say(day, { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, NB);
export const dayText = (ts, zone) => {
  const day = dayIn(ts, zone), now = Date.now();
  if (day === dayIn(now, zone)) return 'today';
  if (day === dayIn(now + 864e5, zone)) return 'tomorrow';
  if (day === dayIn(now - 864e5, zone)) return 'yesterday';
  return `${say(day, { weekday: 'short' })} ${say(day, { day: 'numeric' })}${NB}${say(day, { month: 'short' })}`;
};
export const whenText = (ts, zone) => { const d = dayText(ts, zone); return `${/^(to|yes)/.test(d) ? d : 'on ' + d} at${NB}${clock(timeIn(ts, zone))}`; };
// "Today, 8 am", "28 Dec, 9:10 am": short, for a step or a message
export const stamp = (ts, zone, now = Date.now()) => {
  const day = dayIn(ts, zone), near = [[0, 'Today'], [864e5, 'Tomorrow'], [-864e5, 'Yesterday']].find(([x]) => day === dayIn(now + x, zone));
  return `${near ? near[1] : `${say(day, { day: 'numeric' })}${NB}${say(day, { month: 'short' })}${day.slice(0, 4) === dayIn(now, zone).slice(0, 4) ? '' : `${NB}${day.slice(0, 4)}`}`}, ${clock(timeIn(ts, zone))}`;
};
export const exactText = (ts, zone) => { const day = dayIn(ts, zone); return `on ${say(day, { weekday: 'short' })} ${say(day, { day: 'numeric' })}${NB}${say(day, { month: 'short' })} at${NB}${clock(timeIn(ts, zone))}`; }; // for messages that are read later
export const ago = (ts, now = Date.now()) => { const m = Math.round((now - ts) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h${m % 60 && m < 360 ? ` ${m % 60} min` : ''}` : `${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? '' : 's'}`; };
export const agoText = (ts, now) => { const a = ago(ts, now); return a === 'just now' ? a : a + ' ago'; };
export const sameClock = (a, b) => offset(Date.now(), a) === offset(Date.now(), b);
export const ageOn = (dob) => { if (!dob) return ''; const [y, m, d] = dob.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d) ? 1 : 0); };

// { day, month, year } -> "1980-08-09", or '' if it is not a real day in the past
export const birthDays = (month, year) => (month ? new Date(Date.UTC(+year || 2000, +month, 0)).getUTCDate() : 31);
export const birthDate = (f) => { if (!f.day || !f.month || !f.year) return ''; const iso = `${f.year}-${String(f.month).padStart(2, '0')}-${String(f.day).padStart(2, '0')}`; return +f.day <= birthDays(f.month, f.year) && iso <= new Date().toISOString().slice(0, 10) ? iso : ''; };
