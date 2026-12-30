// The words for the patient's message, and how a visit time is written.
import { CONFIG, first, kind } from './config.js';
import { clock, dayIn, exactText, timeIn, townOf, whenText } from './places.js';
import { usePortal } from './context.js';

const start = (t) => t.replace(/^./, (x) => x.toUpperCase());

// The message to the patient. No health details: other people may see the phone.
export const patientMessage = (c, pin) => {
  const zone = c.place.zone || CONFIG.homeZone;
  const when = c.offer ? ` with ${c.offer.doctor} is ${exactText(c.offer.at, zone)}${townOf(c.place) ? `, ${townOf(c.place)} time` : ''}` : ' is booked';
  const name = first(c.patient.name);
  return `Hello${name && ` ${name}`}, your video visit${name ? '' : ` (case ${c.no})`}${when}. Open this link at that time: ${c.link} ${pin ? `Your PIN is ${pin}. Please do not share it. ` : ''}${CONFIG.siteName}`;
};

// The message to the doctor, with the doctor's own PIN. Only our team has it.
export const doctorInvite = (c, pin) => `${CONFIG.siteName}, case ${c.no}. Video visit${c.offer ? ` ${exactText(c.offer.at, CONFIG.homeZone)}, ${CONFIG.homeZoneName}${c.place.zone ? ` (${exactText(c.offer.at, c.place.zone)} for the patient)` : ''}` : ''}. Link: ${c.link}${pin ? ` Your PIN is ${pin}. Please do not share it.` : ''}`;

// "Today at 4 pm in Goa (2 pm for you)". A case from the old dashboard has only the day and time from its form.
export function useWhen() {
  const { me, side } = usePortal();
  return (c) => {
    if (!c.offer) return c.wantText;
    const zone = c.place.zone || me.zone, day = dayIn(c.offer.at, me.zone), other = `${day} ${timeIn(c.offer.at, me.zone)}` !== `${dayIn(c.offer.at, zone)} ${timeIn(c.offer.at, zone)}`;
    const mine = `${day === dayIn(c.offer.at, zone) ? '' : exactText(c.offer.at, me.zone).replace(/ at.*/, '') + ', '}${clock(timeIn(c.offer.at, me.zone))} ${side === 'team' ? CONFIG.homeZoneName : 'your time'}`;
    return `${start(whenText(c.offer.at, zone))}${townOf(c.place) ? ` in ${townOf(c.place)}` : ''}${other ? ` (${mine})` : ''}`;
  };
}
// Who sees which place: the clinic, the patient's address, or by video
export const where = (c) => { const k = kind(c); return [k === 'clinic' ? 'Clinic' : 'Where', k === 'clinic' ? c.offer?.place : k === 'house' ? c.place.address : 'By video']; };
// From when a video link can be made: 48 hours before the visit, on the clock of `zone`
export const fromText = (c, zone, name) => `The video link can be made from ${exactText(c.video.from, zone).replace(/^on /, '')} (${name}), 48 hours before the visit.`;
