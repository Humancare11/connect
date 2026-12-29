// What the team typed about a visit, while they are on the page that chooses the doctor. Only in memory, so nothing about
// a patient is in the address or stays in the browser.
const drafts = new Map();
export const readDraft = (id) => drafts.get(id);
export const keepDraft = (id, draft) => { drafts.set(id, { ...drafts.get(id), ...draft }); };
export const dropDraft = (id) => { drafts.delete(id); };

// The doctor of the approved list, as the form needs it. Another doctor starts with no files ticked.
export const chosen = (doctor, before) => ({
  doctorId: String(doctor.mongoId), doctor: doctor.name, field: doctor.specialty || 'Doctor', languages: (doctor.languages || []).join(', '), typed: false,
  ...(before === String(doctor.mongoId) ? {} : { share: [] }),
});
