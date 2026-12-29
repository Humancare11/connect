// The words people see for each step. What to do next (`c.todo`) comes from the server, so the rules are in one place.
import { kind } from './config.js';

const WORDS = {
  partner: { sent: 'Finding a doctor', offer: 'Please approve', approved: 'Setting up the visit', ready: 'Visit booked', live: 'Visit going on', report: 'Report coming', check: 'Report coming', done: 'Report ready', billed: 'Bill to pay', paid: 'Finished', cancelled: 'Cancelled' },
  team: { sent: 'New case', offer: 'Waiting for partner', approved: 'Partner approved', ready: 'Visit booked', live: 'Visit going on', report: 'Waiting for doctor', check: 'Report to check', done: 'Report sent', billed: 'Waiting for payment', paid: 'Finished', cancelled: 'Cancelled' },
};
export function status(c, side) {
  const asked = c.more?.state === 'asked' && c.stage === 'done', team = side === 'team';
  if (team && c.spareAsked && ['ready', 'live'].includes(c.stage)) return { text: 'Link not working', color: 'red' };
  // Cases from the old dashboard can be finished without a report or a bill here.
  if (c.stage === 'billed' && !c.bill) return { text: 'Finished', color: 'green' };
  if (c.stage === 'done' && !c.reported && !asked) return { text: 'Visit finished', color: c.todo ? 'amber' : 'green' };
  const text = asked ? (team ? 'Waiting for partner' : 'Please approve') : WORDS[side][c.stage];
  const color = c.stage === 'cancelled' ? 'grey' : text === 'Finished' ? 'green' : text === 'Please approve' || text === 'Bill to pay' || (team && c.todo) ? 'amber' : c.stage === 'done' ? 'green' : 'blue';
  return { text, color };
}
// The one button in each row
export function button(c, side) {
  const video = kind(c) === 'video';
  if (c.todo) return { text: { offer: 'Approve', more: 'Approve', answer: 'Answer', report: 'Read report', spare: 'Change link', find: 'Find a doctor', open: video ? 'Add video link' : 'Confirm visit', check: 'Check report', bill: 'Send bill' }[c.todo.id], main: true };
  if (side === 'partner' && c.stage === 'ready' && c.link && !c.linkSent) return { text: 'Send link', main: true };
  if (side === 'partner' && c.stage === 'billed' && c.bill) return { text: 'View bill', main: true };
  return { text: 'Open', main: false };
}
export const STEPS = {
  partner: ['Case sent', 'We find a doctor', 'You approve', 'Visit', 'Report', 'Bill'],
  team: ['Case received', 'Find a doctor', 'Partner approves', 'Visit', 'Report', 'Bill'],
};
const DONE = { sent: 1, offer: 2, approved: 3, ready: 3, live: 3, report: 4, check: 4, done: 5, billed: 5, paid: 6, cancelled: 0 };
export const stepsDone = (c) => (c.stage === 'billed' && !c.bill ? 6 : DONE[c.stage]);
