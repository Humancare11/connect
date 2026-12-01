// Upload addresses with a same-origin API (VITE_API_URL empty) and with a separate API host.
// Run: node --test tests/  (from frontend/).
import test from "node:test";
import assert from "node:assert/strict";
import { createUploadUrlNormalizer } from "../src/utils/uploadUrls.js";

const sameOrigin = createUploadUrlNormalizer("", "https://humancareconnect.in");

test("same-origin: keys and paths become relative /api/uploads paths", () => {
  assert.equal(sameOrigin("doctors/1/photo.jpg"), "/api/uploads/doctors/1/photo.jpg");
  assert.equal(sameOrigin("/uploads/a.pdf"), "/api/uploads/a.pdf");
  assert.equal(sameOrigin("/api/uploads/doctors/1/photo.jpg"), "/api/uploads/doctors/1/photo.jpg");
});

test("same-origin: full .co and .in upload addresses are our own", () => {
  for (const host of ["humancareconnect.co", "www.humancareconnect.co", "humancareconnect.in", "www.humancareconnect.in"]) {
    assert.equal(sameOrigin(`https://${host}/api/uploads/doctors/1/a.jpg`), "/api/uploads/doctors/1/a.jpg", host);
    assert.equal(sameOrigin(`https://${host}/uploads/a.jpg`), "/api/uploads/a.jpg", host);
  }
});

test("same-origin: other hosts (S3, look-alikes) are left alone", () => {
  for (const url of [
    "https://bucket.s3.amazonaws.com/uploads/a.jpg?X-Amz-Signature=abc",
    "https://humancareconnect.co.example.com/uploads/a.jpg",
    "https://example.com/api/uploads/a.jpg",
  ]) assert.equal(sameOrigin(url), url);
});

test("a separate API host keeps the old behaviour", () => {
  const split = createUploadUrlNormalizer("http://localhost:5000/", "http://localhost:5173");
  assert.equal(split("doctors/1/a.jpg"), "http://localhost:5000/api/uploads/doctors/1/a.jpg");
  assert.equal(split("http://localhost:5000/uploads/a.jpg"), "http://localhost:5000/api/uploads/a.jpg");
  const other = "https://humancareconnect.co/api/uploads/a.jpg";
  assert.equal(split(other), other);
});

test("nested data is rewritten; raw key fields are not", () => {
  const out = sameOrigin({ files: [{ url: "doctors/1/a.jpg", key: "doctors/1/a.jpg", storageKey: "uploads/b" }] });
  assert.deepEqual(out, { files: [{ url: "/api/uploads/doctors/1/a.jpg", key: "doctors/1/a.jpg", storageKey: "uploads/b" }] });
});
