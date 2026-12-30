// The patient's own details. All of them are optional in the partner dashboard, but what somebody types must look right.
const { cleanText, cleanDate } = require("../../utils/partnerCaseHelpers");

// A case must have a name in the database, and the old pages show it as it is. So a case without one is saved with these
// words, and `nameOf` gives '' for it.
const NO_NAME = "No name given";
const nameOf = (c) => (c?.patient?.name === NO_NAME ? "" : c?.patient?.name || "");

const GENDERS = ["Female", "Male", "Other", "Not stated"];
const EMAIL = /^\S+@\S+\.\S{2,}$/;
const isDay = (day, at) => Boolean(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day && day <= at.toISOString().slice(0, 10);

// Each one gives the clean value, '' when nothing was typed, or null when it does not look right.
const READ = {
  name: (v) => { const x = cleanText(v, 90); return !x || x.length > 1 ? x : null; },
  gender: (v) => { const x = cleanText(v, 20); return !x || GENDERS.includes(x) ? x : null; },
  dob: (v, at) => { const x = cleanText(v, 20); return !x || isDay(cleanDate(x), at) ? x : null; },
  // Only a country code, such as +91, is no phone number.
  phone: (v) => { const x = cleanText(v, 40); return !x || /^\+\d{0,4}$/.test(x) ? "" : /^\+?[\d\s().-]{5,}$/.test(x) && x.replace(/\D/g, "").length > 4 ? x : null; },
  email: (v) => { const x = cleanText(v, 120).toLowerCase(); return !x || EMAIL.test(x) ? x : null; },
};
const WRONG = { name: "Type the full name, or leave it empty.", gender: "Choose the gender, or leave it empty.", dob: "Check the date of birth.", phone: "Check the phone number.", email: "Check the email." };

// What is still missing, in the words that both sides see.
const missingOf = (c, email) => [!nameOf(c) && "name", !c.patient?.gender && "gender", !c.patient?.dob && "date of birth", !READ.phone(c.patient?.phone) && "phone", !email && "email"].filter(Boolean);

module.exports = { NO_NAME, nameOf, READ, WRONG, missingOf };
