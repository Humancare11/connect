// The rules of the new case form, without the screen. The server checks everything again (services/partnerPortal/cases.js).
import { CONFIG, needsPharmacy, service } from './config.js';
import { birthDate, countryName, joinPhone, moment, stateWord, statesOf, zoneFor } from './places.js';

export const EMPTY = { partner: '', name: '', gender: '', day: '', month: '', year: '', service: CONFIG.services[0].id, problem: '', urgency: 'routine', when: 'soon', date: '', time: '', city: '', state: '', country: '', zone: '', address: '', dial: 'IN', prefix: '91', phone: '', email: '', language: 'English', ref: '', policy: '', pharmacyBy: 'type', pharmacy: '', note: '', agree: false, countryByHand: false };
// What the form is after somebody changed a box. The country follows the phone until somebody chooses a country: a code
// from the list (`picked`, also India again) or a typed number, but not the India that the form starts with.
export function changed(f, { picked, ...change }) {
  const n = { ...f, ...change };
  if ('country' in change) n.countryByHand = true;
  else if (!f.countryByHand && (picked || n.dial !== f.dial || n.phone !== f.phone)) n.country = countryName(n.dial) ? n.dial : '';
  const moved = n.country !== f.country;
  if (moved) { n.state = ''; n.city = ''; }
  if ('state' in change && n.state !== f.state) n.city = '';
  if (moved || 'country' in change || 'state' in change || 'city' in change) n.zone = n.country ? zoneFor(n.country, n.state, n.city) : '';
  return n;
}
// Which boxes are on which step
export const STEP = { partner: 1, name: 1, gender: 1, birth: 1, phone: 1, email: 1, problem: 2, country: 3, state: 3, city: 3, address: 3, pharmacy: 3, when: 3, agree: 5 };
export const NAMES = ['Patient', 'Problem', 'Place and time', 'Papers', 'Check and send'];

export function faults(f, team, now = Date.now()) {
  const e = {}, digits = f.phone.replace(/\D/g, ''), kind = service(f.service).kind;
  if (team && !f.partner) e.partner = 'Choose the partner';
  // Nothing about the patient is required, but what is typed must look right.
  if (f.name.trim().length === 1) e.name = 'Type the full name, or leave it empty';
  if (!birthDate(f) && (f.day || f.month || f.year)) e.birth = f.day && f.month && f.year ? 'This date does not look right' : 'Choose the day, month and year, or none of them';
  if (digits && (digits.length < 5 || digits.length > 13)) e.phone = 'This number does not look right';
  if (f.email.trim() && !/^\S+@\S+\.\S{2,}$/.test(f.email.trim())) e.email = 'This email does not look right';
  if (f.problem.trim().replace(/[.\s]+$/, '').length < 3) e.problem = 'Say what is wrong, in a few words';
  if (f.when === 'pick' && !(f.date && f.time && moment(f.date, f.time, f.zone || 'UTC') > now)) e.when = 'Choose a day and time that is still to come';
  if (!f.country) e.country = 'Choose the country';
  else if (!f.state && statesOf(f.country).length) e.state = `Choose the ${stateWord(f.country).toLowerCase()}`;
  if (kind !== 'video' && f.country && !f.city.trim()) e.city = 'Choose or type the city'; // a video visit does not need a city
  if (kind === 'house' && f.address.trim().length < 5) e.address = 'The doctor needs the hotel or street';
  if (needsPharmacy(f.country) && f.pharmacyBy === 'type' && f.pharmacy.trim().length < 5) e.pharmacy = 'Type the pharmacy and its address';
  if (!f.agree) e.agree = 'Tick this box to go on';
  return e;
}
// What is not filled in, in the same words as on the case page. It never stops a case.
export const notFilled = (f) => [!f.name.trim() && 'name', !f.gender && 'gender', !birthDate(f) && 'date of birth', !joinPhone(f) && 'phone', !f.email.trim() && 'email', needsPharmacy(f.country) && f.pharmacyBy === 'later' && 'pharmacy'].filter(Boolean);
// What is sent to the server
export const toServer = (f, requestId, files) => ({
  requestId, files, partner: f.partner || undefined, name: f.name, gender: f.gender, dob: birthDate(f), phone: joinPhone(f), phoneCountry: joinPhone(f) && f.dial, email: f.email, language: f.language,
  service: f.service, problem: f.problem, urgency: f.urgency, country: f.country, state: f.state, city: f.city, address: f.address, pharmacy: needsPharmacy(f.country) && f.pharmacyBy === 'type' ? f.pharmacy : '',
  zone: f.zone, at: f.when === 'pick' ? moment(f.date, f.time, f.zone) : 0, ref: f.ref, policy: f.policy, note: f.note, agree: f.agree,
});
