// The medical report as a paper, and the case list for Excel. Both are made in the browser. Bills are the invoices of the server.
import { CONFIG, fromCents, fullName, service } from './config.js';
import { clock, dateText, dayIn, placeFull, timeIn } from './places.js';
import { makePdf } from './pdf.js';
import { status } from './status.js';

const on = (ts, zone) => `${dateText(dayIn(ts, zone))}, ${clock(timeIn(ts, zone))}`;
const zoneOf = (c) => c.place.zone || CONFIG.homeZone;
export const reportPdf = (c, r = c.report) => ({ name: `Medical report ${c.no}.pdf`, data: makePdf((d) => {
  const head = (t, text) => { if (text) d.space(10).text(t, { bold: true, size: 13 }).space(3).text(text); };
  d.band(CONFIG.siteName).space(10).text('Medical report', { size: 24, bold: true }).space(4).line().row('Case', c.no);
  if (c.ref) d.row('Reference', c.ref);
  d.row('Patient', fullName(c)).row('Date of birth', c.patient.dob ? dateText(c.patient.dob) : 'Not given').row('Visit', [service(c.service).name, placeFull(c.place)].filter(Boolean).join(', '));
  if (c.offer) d.row('Time', `${on(c.offer.at, zoneOf(c))}${c.place.zone ? " (patient's time)" : ` (${CONFIG.homeZoneName})`}`);
  if (c.doctor) d.row('Doctor', c.offer ? `${c.doctor}, ${c.offer.field}` : c.doctor);
  d.row('Problem', c.problem).line();
  head('What the doctor found', r.found); head('What the doctor advised', r.advice); head('Medicines', r.medicines);
  if (r.rx === 'none') d.space(10).text('No medicine was needed.');
  d.line().space(8).text(`Questions: ${CONFIG.supportEmail}`, { size: 9.5, color: '0.29 0.33 0.45' });
}) });

const cell = (v) => { const t = String(v ?? ''); const safe = /^[=+\-@\t\r]/.test(t) ? "'" + t : t; return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }; // a leading = or + could run as a formula in Excel
const sum = (cents) => (cents ? fromCents(cents) : '');
export const casesCsvText = (list, side) => {
  const team = side === 'team';
  const rows = list.map((c) => [c.no, c.ref, ...(team ? [c.partner] : []), fullName(c), c.patient.dob, service(c.service).name, c.problem, c.place.city, c.place.state, c.place.country, c.urgency, on(c.at, CONFIG.homeZone), c.doctor, c.offer ? on(c.offer.at, zoneOf(c)) : '', (c.bill || c.offer || c.gop)?.currency?.toUpperCase() || '', sum(c.gop?.limit), sum(c.bill?.amount), ...(team ? [sum(c.offer?.cost)] : []), status(c, side).text]);
  return [['Case', 'Reference', ...(team ? ['Partner'] : []), 'Patient', 'Date of birth', 'Service', 'Problem', 'City', 'State', 'Country', 'Urgency', 'Sent', 'Doctor', 'Visit (patient time)', 'Currency', 'Approved', 'Billed', ...(team ? ['Doctor cost'] : []), 'Status'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
};
export const casesCsv = (list, side) => ({ name: 'Humancare cases.csv', data: new Blob(['\ufeff' + casesCsvText(list, side)], { type: 'text/csv' }) });
