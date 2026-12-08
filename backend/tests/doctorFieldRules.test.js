const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const rules = require("../utils/doctorFieldRules");

const FRONTEND = path.join(__dirname, "../../frontend/src/pages/doctors/enrollment/fieldRules.js");
const NOW = new Date(2026, 11, 8); // 8 December 2026
const errorsFor = (data, stored = {}) => rules.validateEnrollmentFields(data, { stored, now: NOW }).errors;
const assertValid = (field, values, extra = {}) => {
  for (const value of values) assert.equal(errorsFor({ ...extra, [field]: value })[field], undefined, `${field} ${JSON.stringify(value)}`);
};
const assertInvalid = (field, values, extra = {}) => {
  for (const value of values) assert.ok(errorsFor({ ...extra, [field]: value })[field], `${field} ${JSON.stringify(value)}`);
};
const long = (n, c = "a") => c.repeat(n);

test("names", () => {
  assertValid("firstName", ["José", "प्रिया", "அருண்", "Mary Jane", long(25)]);
  assertInvalid("firstName", ["O'Brien", "O’Brien", "Mary-Jane", "Dr. A", "J0hn", "@#$", "....", "12345", "<script>", "J", long(26), { a: 1 }]);
  assertValid("surname", ["K", "van der Berg", long(25)]);
  assertInvalid("surname", ["O'Brien", "!!!", long(26)]);
  // Signup keeps the full-name rule.
  assert.ok(rules.isValidName("Mary-Jane O'Brien") && rules.isValidName(long(50)));
  assertValid("accountHolderName", [long(100)]);
  assertInvalid("accountHolderName", ["123", long(101)]);
});

test("mobile numbers", () => {
  const phone = (countryCode, phoneNumber) => errorsFor({ countryCode, phoneNumber }).phoneNumber;
  assert.equal(phone("+91", "9876543210"), undefined);
  assert.equal(phone("+1", "2025550123"), undefined);
  assert.equal(phone("+91", ""), undefined);
  for (const [code, number] of [["+91", "1"], ["+91", "987654321"], ["+91", "98765432101"], ["+1", "1234567890123456"], ["+1", "20255abc23"], ["+999999", "123456"]]) {
    assert.ok(phone(code, number), `${code} ${number}`);
  }
  // The other half of the pair comes from the saved record.
  assert.ok(errorsFor({ countryCode: "+91" }, { phoneNumber: "123456" }).phoneNumber);
});

test("date of birth", () => {
  assertValid("dob", ["2008-12-08", "1985-04-02", "1926-12-08"]);
  assertInvalid("dob", ["2026-12-09", "2026-12-08", "2008-12-09", "1925-12-08", "abc", "1985-02-30", "02/04/1985"]);
});

test("choices", () => {
  assertValid("gender", ["Female", "Male", "Other", "Prefer not to say"]);
  assertInvalid("gender", ["Alien", "Others", "Non-binary"]);
  assert.equal(errorsFor({ gender: "Others" }, { gender: "Others" }).gender, undefined);
  for (const field of ["country", "registrationCountry", "payoutCountry"]) {
    assertValid(field, ["IN", "US"]);
    assertInvalid(field, ["ZZ", "India"]);
  }
  assertValid("languagesKnown", [["English", "Tamil"], []]);
  assertInvalid("languagesKnown", [["Klingon"], "English", Array(21).fill("English")]);
  assert.equal(errorsFor({ languagesKnown: ["Malayalam"] }, { languagesKnown: ["Malayalam"] }).languagesKnown, undefined);
  assertValid("specialization", ["Cardiology", "OB/GYN", "Other", "Sports Medicine"]);
  assertInvalid("specialization", ["123", "<b>", long(61)]);
  assertValid("consultationDuration", [15, 20, "30", 45, 60]);
  assertInvalid("consultationDuration", [99999, 25]);
  assertValid("feeInputMode", ["patient", "doctor"]);
  assertInvalid("feeInputMode", ["free"]);
  assertValid("feeCurrency", ["USD", "EUR", "GBP", "INR", "SGD"]);
  assertInvalid("feeCurrency", ["XXX", "AED"]);
  assertValid("timezone", ["Asia/Kolkata", "Europe/London (GMT/BST)"]);
  assertInvalid("timezone", ["Mars/Base"]);
});

test("free text", () => {
  assertValid("city", ["St. Louis", "Winston-Salem", "N'Djamena", "Zürich", "சென்னை", long(25)]);
  assertInvalid("city", ["@@@", "Area 51", long(26)]);
  assertValid("zip", ["600001", "SW1A 1AA", "12345-678"]);
  assertInvalid("zip", ["!!!!", "12", long(11, "1")]);
  assertValid("address", [long(200)]);
  assertInvalid("address", [long(201), "<x>"]);
  assertValid("medicalCouncilName", ["TN Medical Council"]);
  assertInvalid("medicalCouncilName", ["123", "a", long(101), "<a>"]);
  assertValid("medicalRegistrationNumber", ["TN-123/4.A"]);
  assertInvalid("medicalRegistrationNumber", ["$$$", "12", long(31, "1")]);
  for (const [field, max] of [["qualification", 100], ["aboutDoctor", 1000], ["availableDaysText", 100], ["availableHoursText", 100], ["bankName", 100]]) {
    assertValid(field, [long(max)]);
    assertInvalid(field, [long(max + 1), "<x>"]);
  }
  assertValid("referralSourceOther", [long(100)]);
  assertInvalid("referralSourceOther", [long(101)]);
  assertValid("accountNumber", ["123456", "GB82WEST12345698765432"]);
  assertInvalid("accountNumber", ["12345", long(35, "1"), "1234 5678"]);
});

test("licence expiry and experience", () => {
  assertValid("licenseExpiryDate", ["2026-12-09", "2030-01-01T00:00:00.000Z", ""]);
  assertInvalid("licenseExpiryDate", ["2026-12-08", "2000-01-01", "abc"]);
  assertValid("experience", [0, 99, "7"]);
  assertInvalid("experience", [-5, 100, 500, 2.5, "abc"]);
  assert.match(errorsFor({ experience: 13, dob: "1996-01-01" }).experience, /age minus 18/);
  assertValid("experience", [12], { dob: "1996-01-01" });
  assertInvalid("experience", [13], { dob: "1996-01-01" });
});

test("ZIP follows the country", () => {
  const cases = {
    IN: [["600001"], ["60001", "6000011", "SW1A 1AA"]],
    US: [["12345", "12345-6789"], ["1234", "123456", "12345-67", "K1A 0B1"]],
    GB: [["SW1A 1AA"], ["!!!!"]],
    CA: [["K1A 0B1"], ["12"]],
    NL: [["1012 AB"], ["1012 AB 1234"]],
  };
  for (const [country, [good, bad]] of Object.entries(cases)) {
    assertValid("zip", good, { country });
    assertInvalid("zip", bad, { country });
  }
  assert.ok(errorsFor({ zip: "SW1A 1AA" }, { country: "IN" }).zip);
});

test("state belongs to the country", () => {
  assertValid("state", ["TN", "Tamil Nadu"], { country: "IN" });
  assertInvalid("state", ["Texas", "ZZ"], { country: "IN" });
  assert.equal(rules.hasStates("IN"), true);
  assert.equal(rules.hasStates("India"), true);
  assert.equal(rules.hasStates("GI"), false);
  assert.equal(rules.stateCode("IN", "Tamil Nadu"), "TN");
  assert.equal(rules.stateName("IN", "TN"), "Tamil Nadu");
  assert.equal(rules.stateName("IN", "Old text"), "Old text");
});

test("an unchanged saved value always passes", () => {
  const stored = {
    firstName: "Mary-Jane", surname: long(40), city: "Sector 5", zip: "ABC", address: long(400),
    state: "Old text", experience: 80, country: "IN", dob: "1996-01-01",
  };
  const same = { ...stored };
  assert.deepEqual(errorsFor(same, stored), {});
  assert.ok(errorsFor({ firstName: "Mary-Ann" }, stored).firstName);
  // A new country re-checks the ZIP and state.
  const moved = errorsFor({ ...same, country: "US" }, stored);
  assert.ok(moved.zip && moved.state);
});

test("fees", () => {
  assertValid("consultantFees", [1, 14.29, 10000]);
  assertInvalid("consultantFees", [-1, 0, 10001, 1.234, 1e9, "abc"]);
  assertValid("consultantFees", [500000], { feeCurrency: "INR" });
  assertInvalid("consultantFees", [500001], { feeCurrency: "INR" });
});

test("empty values are allowed; partial: false also asks for the required ones", () => {
  assert.deepEqual(errorsFor({ firstName: "", dob: null, city: "   " }), {});
  const { errors } = rules.validateEnrollmentFields({}, { partial: false, required: ["zip"] });
  assert.ok(errors.zip);
});

test("the frontend copy of the rules cannot drift from the backend", async () => {
  const shared = (file) => {
    const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    return text.slice(text.indexOf("// ---- shared rules: start"), text.indexOf("// ---- shared rules: end"));
  };
  const backend = shared(path.join(__dirname, "../utils/doctorFieldRules.js"));
  assert.ok(backend.length > 1000);
  assert.equal(shared(FRONTEND), backend);
  // The frontend tables, as loaded (skipped where the frontend's dependencies are not installed).
  if (!fs.existsSync(path.join(__dirname, "../../frontend/node_modules/libphonenumber-js"))) return;
  const frontend = await import(pathToFileURL(FRONTEND).href);
  for (const name of ["LIMITS", "MESSAGES", "GENDERS", "LANGUAGES", "SPECIALTIES", "DURATIONS", "FEE_CURRENCIES", "FEE_CAPS"]) {
    assert.deepEqual(frontend[name], rules[name], name);
  }
});
