import { test } from "node:test";
import assert from "node:assert/strict";
import { relatedLinksFor, articleLinks, conditionsMentionedIn } from "./relatedLinks.js";
import { SEO_ROUTES, isIndexable } from "./routes.js";

const indexable = Object.keys(SEO_ROUTES).filter(isIndexable);

test("every block links only to indexable pages, never to itself, at most 10 links, no duplicates", () => {
  for (const path of indexable) {
    const block = relatedLinksFor(path);
    if (!block) continue;
    const hrefs = block.links.map((l) => l.href);
    assert.ok(hrefs.length >= 1 && hrefs.length <= 10, `${path}: ${hrefs.length} links`);
    assert.equal(new Set(hrefs).size, hrefs.length, path);
    for (const l of block.links) {
      assert.ok(isIndexable(l.href), `${path} -> ${l.href}`);
      assert.notEqual(l.href, path);
      assert.ok(l.label && l.label.trim(), `${path} -> ${l.href} has a label`);
    }
  }
});

test("every page that has a block is linked from another page's block (rings)", () => {
  const withBlock = indexable.filter((p) => relatedLinksFor(p));
  const inbound = new Set(withBlock.flatMap((p) => relatedLinksFor(p).links.map((l) => l.href)));
  for (const p of withBlock) assert.ok(inbound.has(p), `${p} gets no related link`);
});

test("pages outside the families get no block", () => {
  for (const path of ["/", "/about-us", "/privacy-policy", "/blogs", "/not-a-page"]) assert.equal(relatedLinksFor(path), null, path);
});

test("articles: other articles, condition pages named in the title, About us", () => {
  const block = articleLinks("/some-db-post", "Asthma: Symptoms, Causes & Treatment");
  const hrefs = block.links.map((l) => l.href);
  assert.ok(hrefs.includes("/chronic-care/pulmonology/asthma"), hrefs.join(" "));
  assert.ok(hrefs.includes("/about-us"));
  assert.ok(hrefs.length <= 10);
  assert.deepEqual(conditionsMentionedIn("Nothing medical here"), []);
});
