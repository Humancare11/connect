// What was typed in the form of a new case, for somebody who leaves it and comes back with the Back button of the browser.
// Only in memory, never written to the device. It belongs to one person: `who` is the account that typed it.
let kept = null;
export const keepCase = (draft) => { kept = draft; };
export const dropCase = () => { kept = null; };
// `back`: they came with Back. "Raise a case" always starts a new, empty form.
export const startCase = (who, back, empty) => { if (!back || kept?.who !== who) kept = { who, f: empty, reached: 1, files: [], requestId: crypto.randomUUID() }; return kept; };
