import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { uploadRequestConfig } from "./uploadAuth.js";

test("the upload call carries the role it is made as, and nothing when none is given (admin pages)", () => {
  assert.deepEqual(uploadRequestConfig({ authRole: "doctor" }), { authRole: "doctor" });
  assert.equal(uploadRequestConfig({ purpose: "document" }), undefined);
  assert.equal(uploadRequestConfig(), undefined);
});

test("both upload requests use it, and the doctor wizard's one upload hook passes authRole doctor", () => {
  const direct = readFileSync(new URL("./directUpload.js", import.meta.url), "utf8");
  assert.equal((direct.match(/uploadRequestConfig\(options\)/g) || []).length, 2, "presign and the fallback upload");
  const fields = readFileSync(new URL("../pages/doctors/enrollment/fields.jsx", import.meta.url), "utf8");
  assert.match(fields, /uploadFileDirectToS3\(file, \{ purpose, authRole: "doctor" \}\)/, "licence rows, document boxes and photo share this hook");
  assert.equal((fields.match(/uploadFileDirectToS3\(/g) || []).length, 1, "no other upload path in the wizard components");
  const admin = readFileSync(new URL("../pages/admin/AdminDoctorEditForm.jsx", import.meta.url), "utf8");
  assert.ok(!/authRole/.test(admin), "the admin edit form does not pass a role");
});
