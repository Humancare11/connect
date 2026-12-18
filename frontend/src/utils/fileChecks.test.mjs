import { test } from "node:test";
import assert from "node:assert/strict";
import { hasPdfHeader } from "./fileChecks.js";

test("a PDF is recognised by its first five bytes, not by its name", async () => {
  assert.equal(await hasPdfHeader(new File(["%PDF-1.7\n..."], "licence.pdf")), true);
  assert.equal(await hasPdfHeader(new File(["PK\u0003\u0004 word file"], "renamed.pdf")), false);
  assert.equal(await hasPdfHeader(new File(["MZ executable"], "licence.pdf")), false);
  assert.equal(await hasPdfHeader(new File(["%PDF"], "short.pdf")), false);
  assert.equal(await hasPdfHeader(new File([], "empty.pdf")), false);
  assert.equal(await hasPdfHeader(null), false);
});
