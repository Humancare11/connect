import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describeDob, licenceStatus, describeFee, formatMoney, splitRegistration, weeklyScheduleChips,
  earlierDetails, licenceDetails, hasEarlierDetails, stepInfo, headerDates, headerSubtitle, getCountryName, getStateName,
} from "./doctorProfileViewHelpers.js";

const NOW = new Date("2026-12-09T12:00:00Z");

test("age from a plain date, including the day before the birthday and leap days", () => {
  assert.equal(describeDob("1966-07-14", NOW).age, 60);
  assert.equal(describeDob("1966-12-09", NOW).age, 60);
  assert.equal(describeDob("1966-12-10", NOW).age, 59);
  assert.equal(describeDob("2000-02-29", NOW).age, 26);
  assert.match(describeDob("1966-07-14", NOW).text, /1966/);
});

test("a date of birth that is not a plain date is shown as typed, without an age", () => {
  assert.deepEqual(describeDob("14/07/1966", NOW), { text: "14/07/1966", age: null });
  assert.deepEqual(describeDob("1966-13-40", NOW), { text: "1966-13-40", age: null });
  assert.deepEqual(describeDob("", NOW), { text: "", age: null });
  assert.deepEqual(describeDob(undefined, NOW), { text: "", age: null });
  assert.equal(describeDob("2999-01-01", NOW).age, null);
});

test("licence status: valid through the expiry day, expired the day after, nothing without a date", () => {
  assert.equal(licenceStatus("2026-12-09T00:00:00.000Z", NOW).state, "valid");
  assert.match(licenceStatus("2026-12-09T00:00:00.000Z", NOW).label, /expires today/);
  assert.equal(licenceStatus("2026-12-08T00:00:00.000Z", NOW).state, "expired");
  assert.equal(licenceStatus("2029-11-30T00:00:00.000Z", NOW).label, "Valid · 2 yrs left");
  assert.equal(licenceStatus("2027-12-20T00:00:00.000Z", NOW).label, "Valid · 1 yr left");
  assert.equal(licenceStatus("2027-03-09T00:00:00.000Z", NOW).label, "Valid · 3 mo left");
  assert.equal(licenceStatus("2026-12-10T00:00:00.000Z", NOW).label, "Valid · 1 day left");
  assert.equal(licenceStatus("2026-12-20T00:00:00.000Z", NOW).label, "Valid · 11 days left");
  assert.deepEqual(licenceStatus("", NOW), { text: "", state: null, label: "" });
  assert.deepEqual(licenceStatus(null, NOW), { text: "", state: null, label: "" });
  assert.deepEqual(licenceStatus("garbage", NOW), { text: "", state: null, label: "" });
});

test("fee breakdown: 70/30 of the patient price, in the record's currency", () => {
  const fee = describeFee({ consultantFees: 1000, feeCurrency: "INR" });
  assert.match(fee.patient, /1,000\.00/);
  assert.match(fee.doctor, /700\.00/);
  assert.match(fee.platform, /300\.00/);
  assert.equal(fee.currency, "INR");
});

test("fee: missing, zero or invalid shows nothing; a bad currency code does not throw", () => {
  assert.equal(describeFee({}), null);
  assert.equal(describeFee({ consultantFees: 0 }), null);
  assert.equal(describeFee({ consultantFees: null }), null);
  assert.equal(describeFee({ consultantFees: "abc" }), null);
  assert.equal(describeFee({ consultantFees: -5 }), null);
  assert.equal(describeFee({ consultantFees: 50 }).currency, "USD");
  assert.equal(formatMoney(12.5, "NOPE1"), "NOPE1 12.50");
});

test("registration number versus NPI: wizard record, old record, and an old licence kept by the wizard", () => {
  assert.deepEqual(splitRegistration({ onboardingVersion: 2, medicalRegistrationNumber: "TN-1", medicalLicense: "TN-1" }), { registration: "TN-1", npi: "" });
  assert.deepEqual(splitRegistration({ onboardingVersion: 2, medicalRegistrationNumber: "TN-1" }), { registration: "TN-1", npi: "" });
  assert.deepEqual(splitRegistration({ medicalRegistrationNumber: "1234567890", medicalLicense: "LIC-9" }), { registration: "LIC-9", npi: "1234567890" });
  assert.deepEqual(splitRegistration({ onboardingVersion: 2, medicalRegistrationNumber: "1234567890", medicalLicense: "LIC-9" }), { registration: "LIC-9", npi: "1234567890" });
  assert.deepEqual(splitRegistration({ medicalRegistrationNumber: "1234567890" }), { registration: "", npi: "1234567890" });
  assert.deepEqual(splitRegistration({ medicalRegistrationNumber: "X", medicalLicense: "X" }), { registration: "X", npi: "" });
  assert.deepEqual(splitRegistration({}), { registration: "", npi: "" });
});

test("weekly schedule: an all-off week is no data; an active week lists every day", () => {
  const off = { Monday: { enabled: false, blocks: [{ start: "09:00", end: "17:00" }] }, Tuesday: { enabled: false, blocks: [] } };
  assert.deepEqual(weeklyScheduleChips(off), []);
  assert.deepEqual(weeklyScheduleChips(undefined), []);
  assert.deepEqual(weeklyScheduleChips("x"), []);
  const week = { Monday: { enabled: true, blocks: [{ start: "09:00", end: "13:00" }] }, Tuesday: { enabled: false, blocks: [] }, Wednesday: { enabled: true, blocks: [] } };
  assert.deepEqual(weeklyScheduleChips(week).map((c) => c.text), ["Mon 09:00–13:00", "Tue off", "Wed on"]);
});

test("earlier details: nothing for a wizard-only record, including an all-off schedule and empty arrays", () => {
  const wizard = {
    onboardingVersion: 2, medicalRegistrationNumber: "TN-1", medicalLicense: "TN-1", specialization: "Cardiology",
    licensedStates: [], internationalLicenses: [""], availability: { Monday: { enabled: false, blocks: [] } },
    subSpecialization: "  ", clinicName: "", consultationMode: undefined,
  };
  assert.deepEqual(earlierDetails(wizard), []);
  assert.equal(hasEarlierDetails(wizard), false);
  assert.equal(hasEarlierDetails({}), false);
  assert.equal(hasEarlierDetails(null), false);
});

test("earlier details: only the filled rows show, grouped", () => {
  const old = {
    country: "US", medicalRegistrationNumber: "1234567890", medicalLicense: "LIC-9", subSpecialization: "Interventional",
    medicalSchool: "Grant", registrationYear: "1990", licensedStates: ["TX", "CA"], clinicName: "Dalvi Heart Clinic",
    paypalId: "p@x.co", idProof: "doctors/x/id.pdf",
    availability: { Monday: { enabled: true, blocks: [{ start: "09:00", end: "13:00" }] } },
  };
  const groups = earlierDetails(old);
  assert.deepEqual(groups.map((g) => g.key), ["professional", "clinic", "schedule", "payout"]);
  assert.deepEqual(groups[0].rows.map((r) => r.label), ["Medical school", "Graduation year"]);
  assert.deepEqual(groups[1].rows.map((r) => r.label), ["Clinic name"]);
  assert.deepEqual(groups[3].rows.map((r) => r.label), ["PayPal ID"]);
  const d = licenceDetails(old);
  assert.equal(d.npi, "1234567890");
  assert.equal(d.subSpecialization, "Interventional");
  assert.equal(d.states, "Texas, California");
  assert.equal(hasEarlierDetails(old), true);
});

test("the six licence fields are not repeated in the earlier details", () => {
  const e = { npiNumber: "1234567893", licensedStates: ["TX"], internationalLicenses: ["IN"], subSpecialization: "X", idProof: "a.pdf", malpracticeInsuranceFile: "m.pdf" };
  assert.equal(hasEarlierDetails(e), false);
  const d = licenceDetails(e);
  assert.equal(d.npi, "1234567893");
  assert.equal(d.countries, "India");
});

test("earlier details: a single row is enough to show the section", () => {
  assert.equal(hasEarlierDetails({ ifscCode: "SWIFT1" }), true);
});

test("step info: statuses and the mandatory flag come from the API; no API data means Not filled", () => {
  const stepStatus = { steps: [{ key: "identity", mandatory: true, status: "completed" }, { key: "payout", mandatory: false, status: "filled" }] };
  assert.deepEqual(stepInfo(stepStatus, "identity"), { mandatory: true, status: "completed", statusLabel: "Completed" });
  assert.deepEqual(stepInfo(stepStatus, "payout"), { mandatory: false, status: "filled", statusLabel: "Filled" });
  assert.deepEqual(stepInfo(undefined, "licence"), { mandatory: true, status: "not_filled", statusLabel: "Not filled" });
  assert.deepEqual(stepInfo(undefined, "availability"), { mandatory: false, status: "not_filled", statusLabel: "Not filled" });
});

test("header dates: Resubmitted only when it differs; missing dates show a dash", () => {
  const labels = (e) => headerDates(e).map((d) => d.label);
  const t1 = "2026-12-01T08:00:00.000Z";
  assert.deepEqual(labels({ submittedAt: t1, lastSubmittedAt: t1, createdAt: t1, updatedAt: t1 }), ["Submitted", "Enrolled", "Last updated"]);
  assert.deepEqual(labels({ submittedAt: t1, lastSubmittedAt: "2026-12-03T09:30:00.000Z", createdAt: t1, updatedAt: t1 }), ["Submitted", "Resubmitted", "Enrolled", "Last updated"]);
  const none = headerDates({});
  assert.deepEqual(none.map((d) => d.value), ["—", "—", "—"]);
});

test("header subtitle skips what is missing", () => {
  assert.equal(headerSubtitle({ specialization: "Cardiology", experience: 45, city: "Mumbai", state: "MH", country: "IN" }), "Cardiology · 45 years experience · Mumbai, Maharashtra, India");
  assert.equal(headerSubtitle({ experience: 1 }), "1 year experience");
  assert.equal(headerSubtitle({}), "");
});

test("names from codes keep unknown values as typed", () => {
  assert.equal(getCountryName("IN"), "India");
  assert.equal(getCountryName("Atlantis"), "Atlantis");
  assert.equal(getCountryName(""), "");
  assert.equal(getStateName("MH", "IN"), "Maharashtra");
  assert.equal(getStateName("Somewhere", "IN"), "Somewhere");
});
