import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf, faqPageNode, faqPageScript } from "./faqSchema.js";

test("every question with an answer becomes a Question, in order", () => {
  const node = faqPageNode([
    { question: "Q1?", answer: "A1." },
    { question: "Q2?", answer: "A2." },
    { question: "Q3?", answer: "A3." },
  ]);
  assert.equal(node["@type"], "FAQPage");
  assert.deepEqual(node.mainEntity.map((q) => q.name), ["Q1?", "Q2?", "Q3?"]);
  assert.deepEqual(node.mainEntity[0].acceptedAnswer, { "@type": "Answer", text: "A1." });
});

test("JSX answers are flattened to text; empty items are skipped; no items gives null", () => {
  const jsx = { props: { children: ["Call ", { props: { children: "us" } }, " today."] } };
  assert.equal(textOf(jsx), "Call us today.");
  const node = faqPageNode([{ question: "Q?", answer: jsx }, { question: "", answer: "x" }, { question: "Q2?" }]);
  assert.equal(node.mainEntity.length, 1);
  assert.equal(node.mainEntity[0].acceptedAnswer.text, "Call us today.");
  assert.equal(faqPageNode([]), null);
  assert.equal(faqPageScript(undefined), null);
});

test("the script body escapes < so an answer cannot close the script tag", () => {
  const s = faqPageScript([{ question: "Q?", answer: "a </script><b>" }]);
  assert.ok(!s.includes("<"));
  assert.equal(JSON.parse(s).mainEntity[0].acceptedAnswer.text, "a </script><b>");
});
