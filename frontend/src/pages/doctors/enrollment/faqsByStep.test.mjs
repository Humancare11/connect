import { test } from "node:test";
import assert from "node:assert/strict";
import * as content from "./content.js";

const { FAQS_BY_STEP, CLINIC_FAQS } = content;

test("six wizard steps, each with its own FAQs (5, 7, 5, 8, 5, 4)", () => {
  assert.deepEqual(Object.keys(FAQS_BY_STEP), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(Object.values(FAQS_BY_STEP).map((list) => list.length), [5, 7, 5, 8, 5, 4]);
});

test("every question and answer has text, and no question keeps its Q<number>. prefix", () => {
  for (const [step, list] of Object.entries(FAQS_BY_STEP)) {
    for (const [question, answer] of list) {
      assert.ok(typeof question === "string" && question.trim(), `step ${step}: empty question`);
      assert.ok(typeof answer === "string" && answer.trim(), `step ${step}: empty answer for "${question}"`);
      assert.doesNotMatch(question, /^\s*Q\d+\s*\./, `step ${step}: "${question}"`);
    }
  }
});

test("no question repeats inside a step", () => {
  for (const list of Object.values(FAQS_BY_STEP)) assert.equal(new Set(list.map(([q]) => q)).size, list.length);
});

test("the old general FAQS list is gone; the clinic FAQs stay", () => {
  assert.equal("FAQS" in content, false);
  assert.equal(CLINIC_FAQS.length, 4);
});
