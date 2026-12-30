// The words people see for each step. What to do next (`c.todo`) comes from the server, so the rules are in one place.
import { kind, toBill } from './config.js';

const WORDS = {
  partner: { sent: 'Finding a doctor', offer: 'Please approve', approved: 'Setting up the visit', ready: 'Visit booked', live: 'Visit going on', report: 'Visit finished', done: 'Report ready', billed: 'Bill to pay', paid: 'Finished', cancelled: 'Cancelled' },
  team: { sent: 'New case', offer: 'Waiting for partner', approved: 'Partner approved', ready: 'Visit booked', live: 'Visit going on', report: 'Visit finished', check: 'Report to check', done: 'Report sent', billed: 'Waiting for payment', paid: 'Finished', cancelled: 'Cancelled' },
};
// The partner told us that the bill is paid, and our team has not answered yet
const saidPaid = (c) => c.stage === 'billed' && c.payment?.state === 'said';
export function status(c, side) {
  const asked = c.more?.state === 'asked' && toBill(c), team = side === 'team';
  if (team && c.spareAsked && ['ready', 'live'].includes(c.stage)) return { text: 'Link not working', color: 'red' };
  // Cases from the old dashboard can be finished without a report or a bill here.
  if (c.stage === 'billed' && !c.bill) return { text: 'Finished', color: 'green' };
  if (saidPaid(c)) return team ? { text: 'Partner says paid', color: 'amber' } : { text: 'Payment sent', color: 'blue' };
  if (['report', 'done'].includes(c.stage) && !c.reported && !asked) return { text: 'Visit finished', color: c.todo ? 'amber' : 'green' };
  const text = asked ? (team ? 'Waiting for partner' : 'Please approve') : WORDS[side][c.stage];
  const color = c.stage === 'cancelled' ? 'grey' : text === 'Finished' ? 'green' : text === 'Please approve' || text === 'Bill to pay' || (team && c.todo) ? 'amber' : c.stage === 'done' ? 'green' : 'blue';
  return { text, color };
}
// There is a link that can be sent. A pasted link is always taken as working
export const linkWorks = (c) => Boolean(c.link) && (!c.video?.room || c.video.room.state === 'open');
// The one button in each row
export function button(c, side) {
  const video = kind(c) === 'video';
  if (c.todo) return { text: { offer: 'Approve', more: 'Approve', answer: 'Answer', report: 'Read report', spare: 'Change link', find: 'Find a doctor', open: video && !c.video ? 'Add video link' : 'Confirm visit', room: 'Make video link', close: 'Close the old link', check: 'Check report', payment: 'Check the payment', bill: 'Send bill' }[c.todo.id], main: true };
  if (side === 'partner' && linkWorks(c) && !c.linkSent && (c.stage === 'ready' || (c.stage === 'live' && c.video?.changed))) return { text: 'Send link', main: true };
  if (side === 'partner' && c.stage === 'billed' && c.bill && !saidPaid(c)) return { text: 'View bill', main: true };
  return { text: 'Open', main: false };
}
const STEPS = {
  partner: ['Case sent', 'We find a doctor', 'You approve', 'Visit', 'Report', 'Bill'],
  team: ['Case received', 'Find a doctor', 'Partner approves', 'Visit', 'Report', 'Bill'],
};
const DONE = { sent: 1, offer: 2, approved: 3, ready: 3, live: 3, report: 4, check: 4, done: 4, billed: 4, cancelled: 0 };
// The names of the steps, and how many are done. "Report" is a step only when there is one: it is optional.
export function steps(c, side) {
  const names = STEPS[side].filter((n) => n !== 'Report' || c.reported || c.stage === 'check');
  const over = c.stage === 'paid' || (c.stage === 'billed' && !c.bill);
  return { names, done: over ? names.length : DONE[c.stage] + Number(c.reported) };
}
// What stands under each step: a time (a number) only when the case has it, or a few words about the bill.
export function stepNotes(c, side) {
  const { names, done } = steps(c, side), all = STEPS[side], asked = c.more?.state === 'asked';
  // The history has the moment of an offer and of an approval. An old case does not, and then nothing is shown.
  const wrote = (words) => c.log.findLast((l) => words.test(l.text))?.at;
  const notes = {
    [all[0]]: c.at,
    [all[1]]: done > 1 && wrote(/^(Found .+ for |Changed to .+ The price is still inside your approval$)/),
    [all[2]]: done > 2 && wrote(/^Approved up to /),
    [all[3]]: done > 2 && c.offer?.at,
    [all[4]]: c.report?.sentAt,
    [all[5]]: c.bill?.at || (toBill(c) ? !asked && (side === 'team' ? 'Send it now' : 'We are preparing it') : done < 4 && 'After the visit'),
  };
  return names.map((n) => notes[n] || '');
}
