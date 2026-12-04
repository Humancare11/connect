// GET /api/geo/country: the visitor's country (ISO2) from the request IP, used to preselect the register form's
// Country and phone code. Offline GeoIP only; "" whenever the country is not known. No database, nothing stored.
const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const express = require("express");
const mongoose = require("mongoose");

const geoIp = require("../utils/geoIp");
const geoRouter = require("../routes/geo");

const record = (iso) => ({ country: { iso_code: iso }, subdivisions: [], city: { names: { en: "Somewhere" } } });
const readerFor = (iso) => ({ get: () => record(iso) });

describe("GET /api/geo/country", () => {
  let server, base;
  const originalLimit = process.env.GEO_CURRENCY_RATE_LIMIT;
  let ipSeq = 0;
  // A fresh public IP per call, so the shared per-IP limiter never interferes between tests.
  const nextIp = () => `81.2.${Math.floor(ipSeq / 200) + 1}.${(ipSeq++ % 200) + 10}`;

  const get = async (ip = nextIp()) => {
    const res = await fetch(`${base}/api/geo/country`, { headers: { "x-forwarded-for": ip } });
    return { status: res.status, body: await res.json(), headers: res.headers };
  };

  before(async () => {
    const app = express();
    app.set("trust proxy", true);
    app.use("/api/geo", geoRouter);
    server = http.createServer(app);
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => {
    geoIp._setReader(null);
    await new Promise((r) => server.close(r));
    if (originalLimit === undefined) delete process.env.GEO_CURRENCY_RATE_LIMIT;
    else process.env.GEO_CURRENCY_RATE_LIMIT = originalLimit;
  });
  beforeEach(() => {
    delete process.env.GEO_CURRENCY_RATE_LIMIT;
    geoIp._setReader(readerFor("US"));
  });

  test("a public IP answers its country code", async () => {
    for (const iso of ["US", "GB", "IN", "AE"]) {
      geoIp._setReader(readerFor(iso));
      const r = await get();
      assert.equal(r.status, 200);
      assert.deepEqual(r.body, { country: iso });
    }
  });

  test("never cached, and the answer carries nothing but the country", async () => {
    const r = await get("8.8.8.8");
    assert.equal(r.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(Object.keys(r.body), ["country"]);
    assert.ok(!JSON.stringify(r.body).includes("8.8.8.8"), "the IP is not echoed back");
  });

  test("private, loopback or unknown IPs answer an empty country", async () => {
    for (const ip of ["127.0.0.1", "10.0.0.5", "192.168.1.20", "::1"]) {
      assert.deepEqual((await get(ip)).body, { country: "" }, ip);
    }
    geoIp._setReader({ get: () => null }); // public IP the database cannot place
    assert.deepEqual((await get()).body, { country: "" });
    geoIp._setReader(readerFor("ZZ")); // not a real country
    assert.deepEqual((await get()).body, { country: "" });
  });

  test("a failing lookup answers an empty country, never an error", async () => {
    geoIp._setReader({ get: () => { throw new Error("corrupt database"); } });
    const r = await get();
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { country: "" });
  });

  test("touches no database", async () => {
    const ops = [];
    mongoose.set("debug", (coll, method) => ops.push(`${coll}.${method}`));
    try {
      await get();
    } finally {
      mongoose.set("debug", false);
    }
    assert.deepEqual(ops, []);
  });

  test("shares the geo per-IP rate limit (429 with Retry-After past the cap)", async () => {
    process.env.GEO_CURRENCY_RATE_LIMIT = "3";
    const ip = "88.64.0.77";
    for (let i = 0; i < 3; i += 1) assert.equal((await get(ip)).status, 200);
    const res = await fetch(`${base}/api/geo/country`, { headers: { "x-forwarded-for": ip } });
    assert.equal(res.status, 429);
    assert.ok(Number(res.headers.get("retry-after")) > 0);
  });
});
