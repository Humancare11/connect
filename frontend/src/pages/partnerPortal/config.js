// Names and settings of the partner dashboard.
export const CONFIG = {
  siteName: 'Humancare Connect',
  logo: '/logo-partner-dashboard.png',
  supportEmail: 'support@humancareconnect.co',
  base: { partner: '/partner-dashboard', team: '/admin-dashboard/partner-cases' },
  homeZone: 'Asia/Kolkata', // our team always sees this time too
  homeZoneName: 'India time',
  pharmacyCountries: ['US', 'CA'], // here prices differ from one pharmacy to the next. The server has the same list
  billDays: 15,
  // `kind` decides how the visit is set up. The ids are the serviceType values on the server.
  services: [
    { id: 'teleconsultation', kind: 'video', name: 'Video visit' },
    { id: 'house-call', kind: 'house', name: 'House call' },
    { id: 'in-clinic', kind: 'clinic', name: 'Clinic visit' },
    { id: 'second-opinion', kind: 'video', name: 'Second opinion' },
    { id: 'fit-to-fly', kind: 'video', name: 'Fit to fly check' },
    { id: 'prescription', kind: 'video', name: 'Prescription' },
  ],
  urgency: [
    { id: 'routine', name: 'Routine' },
    { id: 'urgent', name: 'Urgent' },
    { id: 'emergency', name: 'Emergency' },
  ],
};
export const service = (id) => CONFIG.services.find((s) => s.id === id) || CONFIG.services[0];
export const urgency = (id) => CONFIG.urgency.find((u) => u.id === id) || CONFIG.urgency[0];
export const kind = (c) => service(c.service).kind;
export const needsPharmacy = (country) => CONFIG.pharmacyCountries.includes(country);
export const isOver = (c) => ['paid', 'cancelled'].includes(c.stage);
// After the visit and before the bill. The medical report is optional
export const toBill = (c) => ['report', 'check', 'done'].includes(c.stage);
// The digits for WhatsApp, or nothing when there is no real number
export const phoneOf = (c) => { const n = c.patient.phone.replace(/\D/g, ''); return n.length > 4 ? n : ''; };
export const first = (name) => (name || '').trim().split(/\s+/)[0];
// A case can be sent without the patient's name. The case number is always next to these words, or part of them.
export const NO_NAME = 'No name given';
export const GENDERS = ['Female', 'Male', 'Other', 'Not stated'];
export const fullName = (c) => c.patient.name || NO_NAME;
// "Rita Ann Sample" -> "RS". Nothing without a name.
export const initials = (c) => { const l = c.patient.name.trim().split(/\s+/).filter(Boolean); return [l[0], l.length > 1 && l.at(-1)].filter(Boolean).map((w) => [...w][0].toUpperCase()).join(''); };
export const shortName = (c) => first(c.patient.name) || `${NO_NAME}, ${c.no}`;
export const inText = (c) => first(c.patient.name) || 'the patient'; // inside a sentence
export const atStart = (c) => first(c.patient.name) || 'The patient';

// The documents of a case in parts, by the side that the server saved with each file. A partner never gets a private file
// from the server. For our team those are the third part, also a report that is not sent yet.
export const docParts = (docs, side) => {
  const theirs = docs.filter((d) => d.side !== 'team'), ours = docs.filter((d) => d.side === 'team');
  return side === 'team' ? { received: theirs, sent: ours.filter((d) => d.see), own: ours.filter((d) => !d.see) } : { received: ours, sent: theirs, own: [] };
};

// Amounts are whole cents, always with their currency.
export const money = (cents, currency = 'usd') => new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase(), minimumFractionDigits: cents % 100 ? 2 : 0 }).format((cents || 0) / 100);
// The sum of some bills, for example "$310 and €80". It never adds dollars to euros.
export const sumText = (bills) => {
  const sums = {};
  for (const b of bills) sums[b.currency] = (sums[b.currency] || 0) + b.amount;
  return Object.entries(sums).map(([currency, cents]) => money(cents, currency)).join(' and ');
};
// The partner says that this bill is paid, and our team did not confirm it yet
export const saidPaid = (b) => !b.paidAt && b.payment?.state === 'said';
export const symbol = (currency = 'usd') => ({ usd: '$', eur: '€', gbp: '£' })[currency] || currency.toUpperCase();
// "1,250.5" -> 125050. Anything that is not an amount gives NaN.
export const toCents = (text) => (/^\d{1,9}(\.\d{0,2})?$/.test(String(text).trim()) ? Math.round(Number(text) * 100) : NaN);
export const fromCents = (cents) => (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100));
export const onlyAmount = (v) => v.replace(/,/g, '').replace(/[^\d.]/g, '');
