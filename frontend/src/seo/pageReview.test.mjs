import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSchema } from "./schema.js";
import { SEO_ROUTES } from "./routes.js";

const ctx = { path: "/x", canonical: "https://humancareconnect.co/x", title: "X", description: "d" };

test("no review fields: the page node has no reviewedBy / lastReviewed", () => {
  const page = buildSchema({ ...ctx, review: {} }).find((n) => n["@type"] === "MedicalWebPage");
  assert.equal("reviewedBy" in page, false);
  assert.equal("lastReviewed" in page, false);
});

test("filled review fields reach the page node", () => {
  const page = buildSchema({ ...ctx, review: { reviewedBy: "Dr A", lastReviewed: "2026-12-01" } }).find((n) => n["@type"] === "MedicalWebPage");
  assert.deepEqual(page.reviewedBy, { "@type": "Person", name: "Dr A" });
  assert.equal(page.lastReviewed, "2026-12-01");
});

test("all review fields are still empty in the SEO map (nothing is shown yet)", () => {
  for (const [path, e] of Object.entries(SEO_ROUTES)) {
    for (const f of ["reviewedBy", "lastReviewed", "references", "faq"]) assert.equal(e[f], undefined, `${path}.${f}`);
  }
});
