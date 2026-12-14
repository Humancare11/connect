import { test } from "node:test";
import assert from "node:assert/strict";
import {
  STATUS, firstServiceProblem, formatDay, sectionsDone, servicesList, statusOf, streetOf, submittedOn, typeAndPlace, updatedOn,
} from "./myClinicsModel.js";

test("status: the admin's new / contacted / closed read as Submitted / Contacted / Closed", () => {
  assert.equal(statusOf({ status: "new" }).label, "Submitted");
  assert.equal(statusOf({ status: "contacted" }).label, "Contacted");
  assert.equal(statusOf({ status: "closed" }).label, "Closed");
  assert.equal(statusOf({ status: "approved" }).label, "Approved");
  assert.equal(statusOf({}).label, "Submitted", "an older listing without a status");
  assert.equal(statusOf({ status: "bogus" }).label, "Submitted");
  assert.equal(statusOf({ status: "closed" }).chip, "green");
  for (const s of Object.values(STATUS)) assert.ok(s.line && s.view.length === 2 && s.edit);
  assert.match(STATUS.closed.edit, /goes back to our team as Submitted/);
});

test("dates: Submitted is the creation day; Last updated is the doctor's change, never the admin's", () => {
  assert.equal(formatDay("2026-12-02T10:00:00Z"), "02 Dec 2026");
  assert.equal(formatDay(""), "");
  assert.equal(formatDay("not a date"), "");
  const l = { createdAt: "2026-12-02T10:00:00Z", doctorUpdatedAt: "2026-12-10T10:00:00Z", updatedAt: "2026-12-12T10:00:00Z", statusUpdatedAt: "2026-12-13T10:00:00Z" };
  assert.equal(submittedOn(l), "02 Dec 2026");
  assert.equal(updatedOn(l), "10 Dec 2026");
  assert.equal(updatedOn({ createdAt: l.createdAt, updatedAt: l.updatedAt }), "02 Dec 2026");
});

test("old and new listings read the same: services, street, place", () => {
  assert.deepEqual(servicesList({ serviceList: ["GP", "Lab"], services: "x" }), ["GP", "Lab"]);
  assert.deepEqual(servicesList({ services: "Cardiology, ENT\nLab 24/7" }), ["Cardiology", "ENT", "Lab 24/7"]);
  assert.deepEqual(servicesList({}), []);
  assert.equal(streetOf({ street: "12 Marine Lines", address: "x" }), "12 Marine Lines");
  assert.equal(streetOf({ address: "1 Old Road, Pune" }), "1 Old Road, Pune");
  assert.equal(typeAndPlace({ clinicType: "Hospital", city: "Pune", countryIso: "IN", country: "India" }), "Hospital · Pune, India");
  assert.equal(typeAndPlace({ city: "Pune" }), "Pune");
});

test("old services with digits or symbols are named, good ones are not", () => {
  assert.equal(firstServiceProblem(["Cardiology", "Diabetes care"]), "");
  assert.match(firstServiceProblem(["Cardiology", "Lab 24/7"]), /letters and spaces only/);
  assert.match(firstServiceProblem(["A"]), /2 to 60/);
  assert.equal(firstServiceProblem([]), "");
});

test("sections: complete or not, the optional one by its text", () => {
  const full = { clinicName: "A Clinic", clinicType: "Hospital", serviceList: ["GP"], contactPerson: "Meera", email: "a@b.co", phoneCode: "+91", phone: "98200", countryIso: "IN", city: "Pune", street: "1 Road", additionalInfo: "Open." };
  assert.deepEqual(sectionsDone(full), [true, true, true, true]);
  assert.deepEqual(sectionsDone({ ...full, additionalInfo: "", street: "", address: "" }), [true, true, false, false]);
  assert.deepEqual(sectionsDone({}), [false, false, false, false]);
});

test("the admin note and admin-only fields are not read by any helper", () => {
  const l = { clinicName: "A", status: "contacted", internalNote: "secret note", statusUpdatedBy: "507f1f77bcf86cd799439011", clinicNameKey: "a" };
  const shown = JSON.stringify([statusOf(l), typeAndPlace(l), servicesList(l), sectionsDone(l), streetOf(l), submittedOn(l), updatedOn(l)]);
  assert.doesNotMatch(shown, /secret|507f1f77|clinicNameKey/);
});
