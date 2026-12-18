import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_COMPANY, createProblem, effectiveSlug, slugFromName, stateLabel, toCreatePayload } from "./whiteLabelCompany.js";

const form = (over = {}) => ({ ...EMPTY_COMPANY, companyName: "Acko General", ...over });

test("the address name is suggested from the company name until it is edited by hand", () => {
  assert.equal(slugFromName("  Acko General Insurance!  "), "acko-general-insurance");
  assert.equal(slugFromName("***"), "");
  assert.equal(effectiveSlug(form(), false), "acko-general");
  assert.equal(effectiveSlug(form({ slug: "Acko-Ins" }), true), "acko-ins");
});

test("the create form needs a name, a valid address name, a valid email and a currency", () => {
  assert.equal(createProblem(form()), "");
  assert.match(createProblem(form({ companyName: "  " })), /company name/);
  assert.match(createProblem(form({ companyName: "***" })), /address name/);
  assert.match(createProblem(form({ slug: "Bad Slug" }), true), /address name/);
  assert.match(createProblem(form({ slug: "-lead" }), true), /address name/);
  assert.match(createProblem(form({ contactEmail: "nope" })), /email/);
  assert.equal(createProblem(form({ contactEmail: "ops@acko.example" })), "");
  assert.match(createProblem(form({ billingCurrency: "xyz" })), /currency/);
});

test("the payload carries no login, no kind and no settings", () => {
  const payload = toCreatePayload(form({ contactEmail: " ops@acko.example ", billingCurrency: "INR", loginEmail: "x@y.z", password: "p", kind: "standard", whiteLabel: {} }));
  assert.deepEqual(Object.keys(payload).sort(), ["address", "billingCurrency", "companyName", "contactEmail", "contactPersonName", "contactPhone", "country", "slug"]);
  assert.equal(payload.slug, "acko-general");
  assert.equal(payload.contactEmail, "ops@acko.example");
  assert.equal(payload.billingCurrency, "inr");
});

test("the list state: Disabled, Draft, Test or Live", () => {
  assert.equal(stateLabel({ active: false, enabled: true, status: "live" }), "Disabled");
  assert.equal(stateLabel({ active: true, enabled: false, status: "live" }), "Draft");
  assert.equal(stateLabel({ active: true, enabled: true, status: "test" }), "Test");
  assert.equal(stateLabel({ active: true, enabled: true, status: "live" }), "Live");
});

import { readFileSync } from "node:fs";
const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");

test("Partner Companies has no white label settings; the Super Admin menu has White Label right under it", () => {
  const companies = read("../PartnerCompaniesTab.jsx");
  assert.doesNotMatch(companies, /White ?Label/i);
  assert.doesNotMatch(companies, /PartnerWhiteLabelTab|whiteLabelTarget/);
  const dash = read("../SuperAdminDashboard.jsx");
  assert.ok(dash.indexOf('setActiveTab("whiteLabel")') > dash.indexOf('setActiveTab("partnerCompanies")'));
  assert.ok(dash.indexOf('setActiveTab("whiteLabel")') < dash.indexOf('setActiveTab("healthcareManagement")'));
  assert.match(dash, /activeTab === "whiteLabel" && <WhiteLabelCompaniesTab/);
});

test("the create screen asks for no login and shows no delete", () => {
  const tab = read("./WhiteLabelCompaniesTab.jsx");
  assert.doesNotMatch(tab, /password|loginEmail/i);
  assert.doesNotMatch(tab, /api\.delete/);
});
