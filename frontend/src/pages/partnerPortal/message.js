// The words for the patient's message, and how a visit time is written.
import { CONFIG, first, kind } from './config.js';
import { clock, dayIn, exactText, timeIn, townOf, whenText } from './places.js';
import { usePortal } from './context.js';

const start = (t) => t.replace(/^./, (x) => x.toUpperCase());

// The message to the patient. No health details: other people may see the phone.
export const patientMessage = (c) => {
  const zone = c.place.zone || CONFIG.homeZone;
  const when = c.offer ? ` with ${c.offer.doctor} is ${exactText(c.offer.at, zone)}${townOf(c.place) ? `, ${townOf(c.place)} time` : ''}` : ' is booked';
  return `Hello ${first(c.patient.name)}, your video visit${when}. Open this link at that time: ${c.link} ${CONFIG.siteName}`;
};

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
