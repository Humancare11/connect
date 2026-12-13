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
  assertValid("timezone", ["Asia/Kolkata (IST)", "America/Argentina/Buenos_Aires", "UTC", "Asia/Calcutta"]);
  assertInvalid("timezone", ["asia/kolkata", "Asia/Kolkata; drop", "Asia", "<b>/x", "Asia/Nowhere"]);
});

test("NPI: exactly ten digits (no check digit), optional until required", () => {
  // Any ten digits are accepted, also one whose Luhn check digit is wrong.
  assertValid("npiNumber", ["1234567893", "1245319599", "1234567890", "1497758545", "0000000000"]);
  assertInvalid("npiNumber", ["123456789", "12345678931", "12345abcde", "1234 567893", "1234567890a", "-123456789"]);
  assert.equal(rules.isValidNpi("1234567893"), true);
  assert.equal(rules.isValidNpi("1497758545"), true);
  assert.equal(rules.isValidNpi("123456789"), false);
  assert.equal(rules.isValidNpi("12345678901"), false);
  assert.equal(rules.isValidNpi("12345ABCDE"), false);
  assert.equal(rules.isValidNpi(1234567890), true, "a number from an older record");
  assert.equal(rules.isUsCountry("US"), true);
  assert.equal(rules.isUsCountry("United States"), true);
  assert.equal(rules.isUsCountry("IN"), false);
  // An old value that breaks the rule is accepted while it stays as stored.
  assert.equal(errorsFor({ npiNumber: "123" }, { npiNumber: "123" }).npiNumber, undefined);
  assert.equal(errorsFor({ timezone: "Old/Label (X)" }, { timezone: "Old/Label (X)" }).timezone, undefined);
});

test("sub-specialization, licensed states and international licences", () => {
  assertValid("subSpecialization", ["Interventional cardiology", "Pain (chronic) / palliative", long(100)]);
  assertInvalid("subSpecialization", ["<b>x</b>", "Cardio123", long(101)]);
  assertValid("licensedStates", [["TX", "CA"], ["Texas"], []]);
  assertInvalid("licensedStates", [["ZZ"], "TX", ["TX", 5]]);
  assertValid("internationalLicenses", [["IN", "GB"], ["India"], []]);
  assertInvalid("internationalLicenses", [["XX"], "IN"]);
});

test("free text", () => {
  assertValid("city", ["St. Louis", "Winston-Salem", "N'Djamena", "Zürich", "சென்னை", long(25)]);
  // A city needs a letter: punctuation alone is refused.
  assertInvalid("city", ["@@@", "Area 51", "Pune123", "---", "...", "' - .", long(26)]);
  assertValid("zip", ["600001", "SW1A 1AA", "12345-678"]);
  assertInvalid("zip", ["!!!!", "12", long(11, "1")]);
  assertValid("address", [long(200)]);
  assertInvalid("address", [long(201), "<x>"]);
  assertValid("medicalCouncilName", ["TN Medical Council", "GMC (UK) - 2019", "Medical Council of India / MCI", "Doctors' & Dentists' Board", "Ordre des médecins", "मेडिकल काउंसिल"]);
  assertInvalid("medicalCouncilName", ["123", "a", long(101), "<a>", "Medical@#$%Council!!123", "a!@#$%^", "MCI 😀", "Council_1", "Council#2"]);
  assertValid("medicalRegistrationNumber", ["TN-123/4.A"]);
  assertInvalid("medicalRegistrationNumber", ["$$$", "12", long(31, "1")]);
  for (const [field, max] of [["qualification", 100], ["aboutDoctor", 1000], ["bankName", 100]]) {
    assertValid(field, [long(max)]);
    assertInvalid(field, [long(max + 1), "<x>"]);
  }
  assertValid("referralSourceOther", [long(100)]);
  assertInvalid("referralSourceOther", [long(101)]);
  // Without a payment method (records saved before it was asked, and "Other"): the old rule.
  assertValid("accountNumber", ["123456", "GB82WEST12345698765432", "abcdef"]);
  assertInvalid("accountNumber", ["12345", long(35, "1"), "1234 5678", "me@paypal.com"]);
});

test("available days and hours: the pickers' text only", () => {
  assertValid("availableDaysText", ["Mon", "Mon, Tue, Wed", "Sat,Sun", "Mon, Tue, Wed, Thu, Fri, Sat, Sun"]);
  assertInvalid("availableDaysText", ["blah blah 123 !!!", "Mon-Fri", "Monday", "Mon, Mon", "mon", "Mon, Funday", long(101)]);
  assertValid("availableHoursText", ["09:00-17:00", "00:00-23:59", "09:00–13:30", "09:00 - 13:00"]);
  assertInvalid("availableHoursText", ["99:99 to abc!!", "25:00-26:00", "17:00-09:00", "09:00-09:00", "9:00-17:00", "09:00", "morning"]);
  assert.equal(rules.MESSAGES.days, "Choose the days you are available");
  assert.equal(errorsFor({ availableHoursText: "17:00-09:00" }).availableHoursText, "Choose a valid start and end time (start before end)");
});

test("payment method and the account details rule that goes with it", () => {
  assertValid("payoutMethod", rules.PAYOUT_METHODS);
  assertInvalid("payoutMethod", ["cash", "Bank transfer", "PAYPAL"]);
  assert.deepEqual(Object.keys(rules.PAYOUT_METHOD_LABELS), rules.PAYOUT_METHODS);
  const account = (payoutMethod, accountNumber, stored = {}) => errorsFor({ payoutMethod, accountNumber }, stored).accountNumber;

  // Bank transfer: letters and digits, 6-34; starting with two letters means an IBAN, checksum included.
  for (const ok of ["12345678", "000123456789", "GB82WEST12345698765432", "gb82west12345698765432", "DE89370400440532013000"]) {
    assert.equal(account("bank", ok), undefined, ok);
  }
  assert.equal(account("bank", "GB82WEST12345698765431"), rules.MESSAGES.iban);
  assert.equal(account("bank", "AB12345678"), rules.MESSAGES.iban);
  for (const bad of ["12345", "1234 5678", "1234-5678", long(35, "1"), "me@bank.com"]) assert.equal(account("bank", bad), rules.MESSAGES.accountBank, bad);
  assert.ok(rules.isIban("GB82 WEST 1234 5698 7654 32".replace(/ /g, "")) && !rules.isIban("GB00WEST12345698765432"));

  // PayPal: an email address.
  assert.equal(account("paypal", "doctor@example.com"), undefined);
  for (const bad of ["12345678", "doctor@example", "doctor example@x.com", `${long(250)}@x.com`]) assert.equal(account("paypal", bad), rules.MESSAGES.accountPaypal, bad);

  // UPI: handle@bank.
  for (const ok of ["name@okaxis", "9876543210@ybl", "dr.priya-1@oksbi"]) assert.equal(account("upi", ok), undefined, ok);
  for (const bad of ["name@ok.axis", "name", "@okaxis", "n@okaxis", "name@1bank", "name@@okaxis"]) assert.equal(account("upi", bad), rules.MESSAGES.accountUpi, bad);

  // Wise: an email address or an account number.
  for (const ok of ["me@wise.com", "12345678", "GB82WEST12345698765432"]) assert.equal(account("wise", ok), undefined, ok);
  for (const bad of ["abc", "GB82WEST12345698765431", "12 34"]) assert.equal(account("wise", bad), rules.MESSAGES.accountWise, bad);

  // Other: the old rule.
  assert.equal(account("other", "abcdef"), undefined);
  assert.equal(account("other", "me@x.com"), rules.MESSAGES.accountNumber);

  // The method can come from the saved record.
  assert.equal(errorsFor({ accountNumber: "me@paypal.com" }, { payoutMethod: "paypal" }).accountNumber, undefined);
  assert.equal(errorsFor({ accountNumber: "12345678" }, { payoutMethod: "paypal" }).accountNumber, rules.MESSAGES.accountPaypal);
});

test("payout: no field is required, whatever has been filled", () => {
  assert.deepEqual(rules.PAYOUT_FIELDS, ["payoutCountry", "accountHolderName", "payoutMethod", "accountNumber"]);
  assert.deepEqual(rules.payoutMissing({ payoutMethod: "paypal" }), []);
  assert.deepEqual(rules.payoutMissing({ payoutCountry: "IN", accountHolderName: "A B", bankName: "HDFC Bank", accountNumber: "123456" }), []);
  assert.deepEqual(rules.payoutMissing({}), []);
});

test("saved values sent back unchanged still pass; a new method re-checks the saved account", () => {
  const stored = {
    medicalCouncilName: "hjfh!!", availableDaysText: "Mon–Fri mornings", availableHoursText: "9am-5pm",
    bankName: "<HDFC>", accountNumber: "1234 5678", city: "Area 51",
  };
  assert.deepEqual(errorsFor({ ...stored }, stored), {});
  // An edited value is judged by the new rule.
  assert.ok(errorsFor({ medicalCouncilName: "hjfh!!?" }, stored).medicalCouncilName);
  assert.ok(errorsFor({ availableDaysText: "Mon–Fri" }, stored).availableDaysText);
  // The account details are only unchanged while the method is.
  const saved = { accountNumber: "12345678", payoutMethod: "bank" };
  assert.equal(errorsFor({ accountNumber: "12345678", payoutMethod: "bank" }, saved).accountNumber, undefined);
  assert.equal(errorsFor({ accountNumber: "12345678", payoutMethod: "paypal" }, saved).accountNumber, rules.MESSAGES.accountPaypal);
  assert.equal(errorsFor({ accountNumber: "1234 5678" }, { accountNumber: "1234 5678" }).accountNumber, undefined);
  assert.ok(errorsFor({ accountNumber: "1234 5678", payoutMethod: "bank" }, { accountNumber: "1234 5678" }).accountNumber);
});

test("licence expiry and experience", () => {
  assertValid("licenseExpiryDate", ["2026-12-08", "2026-12-09", "2030-01-01T00:00:00.000Z", ""]);
  assertInvalid("licenseExpiryDate", ["2026-12-07", "2000-01-01", "abc"]);
  assert.equal(errorsFor({ licenseExpiryDate: "2026-12-07" }).licenseExpiryDate, "Expiry date cannot be in the past");
  // An old past date that is sent back unchanged still passes.
  assert.equal(errorsFor({ licenseExpiryDate: "2020-01-01" }, { licenseExpiryDate: "2020-01-01" }).licenseExpiryDate, undefined);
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

test("house call and clinical visit fees: valid amount, own currency, never assumed", () => {
  assertValid("houseCallFee", [150, "150.50"], { houseCallCurrency: "USD" });
  assertInvalid("houseCallFee", [-1, "abc", 0.001], { houseCallCurrency: "USD" });
  assertValid("clinicVisitFee", [80], { clinicVisitCurrency: "INR" });
  assertValid("houseCallCurrency", ["USD", "EUR", "GBP", "INR", "SGD"]);
  assertInvalid("clinicVisitCurrency", ["XXX", "AED"]);
  assert.ok(errorsFor({ houseCallFee: 150 }).houseCallCurrency, "a fee needs its currency");
  assert.ok(errorsFor({ clinicVisitFee: 150, houseCallCurrency: "USD" }).clinicVisitCurrency, "the currency of another service does not count");
  assert.equal(errorsFor({ houseCallFee: 150, houseCallCurrency: "USD" }).houseCallCurrency, undefined);
  assert.equal(errorsFor({ houseCallFee: null, clinicVisitFee: "" }).houseCallFee, undefined, "clearing a fee is allowed");
});

test("licence documents: one per listed US state (US registration only) and per country; kept only while listed", () => {
  const record = { registrationCountry: "US", licensedStates: ["CA", "Texas"], internationalLicenses: ["AE"],
    additionalLicences: [{ kind: "us_state", name: "CA", file: "doctors/a/ca.pdf" }] };
  assert.deepEqual(rules.missingLicenceFiles(record).map((m) => m.label), ["Licence for Texas", "Licence for United Arab Emirates"]);
  // The states are asked of a US registration only; the countries of everyone.
  assert.deepEqual(rules.missingLicenceFiles({ ...record, registrationCountry: "IN" }).map((m) => m.label), ["Licence for United Arab Emirates"]);
  assert.deepEqual(rules.missingLicenceFiles({ registrationCountry: "US" }), []);
  // A document follows its place: a state that is no longer listed loses it, a place is never kept twice.
  const entries = [
    { kind: "us_state", name: "CA", file: "a.pdf" }, { kind: "us_state", name: "NY", file: "b.pdf" },
    { kind: "country", name: "AE", file: "c.pdf" }, { kind: "country", name: "United Arab Emirates", file: "d.pdf" },
  ];
  assert.deepEqual(rules.keepChosenLicences(entries, record), [
    { kind: "us_state", name: "CA", file: "a.pdf" }, { kind: "country", name: "AE", file: "d.pdf" },
  ]);
  // The format rule.
  const errorsFor = (value) => rules.validateEnrollmentFields({ additionalLicences: value }).errors.additionalLicences;
  assert.equal(errorsFor([{ kind: "us_state", name: "TX", file: "doctors/a/tx.pdf" }]), undefined);
  assert.ok(errorsFor([{ kind: "us_state", name: "ZZ", file: "doctors/a/tx.pdf" }]), "not a state");
  assert.ok(errorsFor([{ kind: "planet", name: "TX", file: "doctors/a/tx.pdf" }]), "not a kind");
  assert.ok(errorsFor([{ kind: "us_state", name: "TX", file: "" }]), "no file");
  assert.ok(errorsFor("TX"), "not a list");
});
