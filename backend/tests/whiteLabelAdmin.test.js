const { test, describe, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const kit = require("./helpers/whiteLabelKit");
const Partner = require("../models/Partner");
const { sanitizeSettings, getConfig } = require("../services/whiteLabel/partnerConfig");

let env, admin;
before(async () => { env = await kit.start(); admin = await kit.makeAdminToken("superadmin"); });
after(async () => { await env.stop(); });
beforeEach(() => { process.env.WHITE_LABEL_ENV = "staging"; });

const api = (method, path, body, token = admin) => kit.call(env.base, method, `/api/superadmin/white-label${path}`, { body, token });
const fresh = async (over) => (await kit.makePartner({ withKey: false, status: "draft", enabled: false, ...over })).partner;

describe("access", () => {
  test("only a Super Admin: no token, a normal admin and a patient are refused", async () => {
    const p = await fresh();
    assert.equal((await api("GET", `/partners/${p._id}`, undefined, "")).status, 401);
    assert.equal((await api("GET", `/partners/${p._id}`, undefined, await kit.makeAdminToken("admin"))).status, 403);
    assert.equal((await api("GET", `/partners/${p._id}`, undefined, await kit.makeAdminToken("user"))).status, 403);
  });
  test("unknown or malformed partner id is 404", async () => {
    assert.equal((await api("GET", "/partners/not-an-id")).status, 404);
    assert.equal((await api("GET", "/partners/64b000000000000000000000")).status, 404);
  });
});

describe("settings", () => {
  test("a new partner reads back with defaults", async () => {
    const p = await fresh();
    const res = await api("GET", `/partners/${p._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "draft");
    assert.equal(res.body.enabled, false);
    assert.deepEqual(res.body.specialties, ["General Practitioner", "Pediatrics", "Dermatology"]);
    assert.deepEqual(res.body.booking, { windowStart: "08:00", windowEnd: "22:00", slotMinutes: 30, maxPerSlot: 3 });
    assert.equal(res.body.priceDisplay.currency, "inr");
    assert.equal(res.body.notifications.patientEmail, false);
  });

  test("a valid edit is saved and only the sent fields change", async () => {
    const p = await fresh();
    const res = await api("PUT", `/partners/${p._id}`, {
      enabled: true,
      theme: { primary: "#0a7d5a" },
      allowedOrigins: ["https://www.acko.example", "https://www.acko.example"],
      services: ["video", "in-clinic"],
      booking: { maxPerSlot: 5 },
      priceDisplay: { amount: 799, currency: "INR" },
      notifications: { patientEmail: true },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(res.body.theme.primary, "#0A7D5A");
    assert.deepEqual(res.body.allowedOrigins, ["https://www.acko.example"]);
    assert.deepEqual(res.body.services, ["video", "in-clinic"]);
    assert.equal(res.body.booking.maxPerSlot, 5);
    assert.equal(res.body.booking.windowStart, "08:00");
    assert.equal(res.body.priceDisplay.amount, 799);
    assert.equal(res.body.priceDisplay.currency, "inr");
    assert.equal(res.body.notifications.patientEmail, true);
    assert.equal(res.body.notifications.patientPush, false);
  });

  test("invalid values are refused with a message and nothing is saved", async () => {
    const p = await fresh();
    const bad = [
      { theme: { primary: "red" } },
      { allowedOrigins: ["http://insecure.example.com"] },
      { allowedOrigins: ["https://x.example.com/path"] },
      { allowedOrigins: ["javascript:alert(1)"] },
      { services: ["video", "teleport"] },
      { services: [] },
      { specialties: [] },
      { sharedDocuments: ["passport"] },
      { eligibility: { mode: "magic" } },
      { eligibility: { verifyUrl: "http://plain.example.com" } },
      { eligibility: { verifyUrl: "https://user:pass@example.com" } },
      { booking: { windowStart: "25:00" } },
      { booking: { slotMinutes: 7 } },
      { booking: { maxPerSlot: 0 } },
      { priceDisplay: { amount: -1 } },
      { priceDisplay: { currency: "btc" } },
      { enabled: "yes" },
      { status: "launched" },
    ];
    for (const body of bad) {
      const res = await api("PUT", `/partners/${p._id}`, body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.ok(res.body.msg);
    }
    const stored = await Partner.findById(p._id);
    assert.equal(getConfig(stored).enabled, false);
    assert.deepEqual(getConfig(stored).allowedOrigins, []);
  });

  test("dotted or operator keys in the body cannot write elsewhere", async () => {
    const p = await fresh();
    const res = await api("PUT", `/partners/${p._id}`, { "whiteLabel.keys": [], $set: { companyName: "hacked" }, companyName: "hacked", slug: "hacked", theme: { "primary": "#112233", "$where": "1" } });
    assert.equal(res.status, 200);
    const stored = await Partner.findById(p._id);
    assert.notEqual(stored.companyName, "hacked");
    assert.notEqual(stored.slug, "hacked");
    assert.equal(stored.whiteLabel.theme.primary, "#112233");
  });

  test("text fields lose control characters and are length limited", () => {
    const { patch } = sanitizeSettings({ invoice: { billToName: "A\u0000B\n" + "x".repeat(500), taxId: "  T1  " } });
    assert.ok(!patch["invoice.billToName"].includes("\u0000"));
    assert.ok(patch["invoice.billToName"].length <= 200);
    assert.equal(patch["invoice.taxId"], "T1");
  });
});

describe("signing keys", () => {
  test("add a key, refuse a duplicate, refuse bad keys", async () => {
    const p = await fresh();
    const k = kit.newKeyPair();
    const add = await api("POST", `/partners/${p._id}/keys`, { publicKey: k.publicPem });
    assert.equal(add.status, 201);
    assert.equal(add.body.kid, k.kid);
    assert.equal(add.body.keys.length, 1);
    assert.equal((await api("POST", `/partners/${p._id}/keys`, { publicKey: k.publicPem })).status, 409);
    for (const publicKey of ["", "junk", k.privateKey.export({ type: "pkcs8", format: "pem" }).toString().slice(0, 5)]) {
      assert.equal((await api("POST", `/partners/${p._id}/keys`, { publicKey })).status, 400);
    }
    const crypto = require("node:crypto");
    const small = crypto.generateKeyPairSync("rsa", { modulusLength: 1024 }).publicKey.export({ type: "spki", format: "pem" }).toString();
    assert.equal((await api("POST", `/partners/${p._id}/keys`, { publicKey: small })).status, 400);
    const ec = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }).publicKey.export({ type: "spki", format: "pem" }).toString();
    assert.equal((await api("POST", `/partners/${p._id}/keys`, { publicKey: ec })).status, 400);
  });

  test("at most five active keys", async () => {
    const p = await fresh();
    for (let i = 0; i < 5; i += 1) assert.equal((await api("POST", `/partners/${p._id}/keys`, { publicKey: kit.newKeyPair().publicPem })).status, 201);
    assert.equal((await api("POST", `/partners/${p._id}/keys`, { publicKey: kit.newKeyPair().publicPem })).status, 409);
  });

  test("rotation: a live partner keeps one active key; retiring after adding the new one works", async () => {
    const { partner, key } = await kit.makePartner({ status: "live" });
    const refuse = await api("POST", `/partners/${partner._id}/keys/${key.kid}/retire`);
    assert.equal(refuse.status, 409);
    const next = kit.newKeyPair();
    await api("POST", `/partners/${partner._id}/keys`, { publicKey: next.publicPem });
    const ok = await api("POST", `/partners/${partner._id}/keys/${key.kid}/retire`);
    assert.equal(ok.status, 200);
    const old = ok.body.keys.find((x) => x.kid === key.kid);
    assert.equal(old.active, false);
    assert.ok(old.retiredAt);
    assert.equal((await api("POST", `/partners/${partner._id}/keys/k-missing/retire`)).status, 404);
  });
});

describe("status, test key and test link", () => {
  test("going live needs white label on and an active key, and removes the test key", async () => {
    const p = await fresh();
    await api("POST", `/partners/${p._id}/test-keypair`);
    assert.equal((await api("PUT", `/partners/${p._id}`, { status: "live" })).status, 409, "not enabled");
    await api("PUT", `/partners/${p._id}`, { enabled: true });
    assert.equal((await api("PUT", `/partners/${p._id}`, { status: "live" })).status, 409, "no real key");
    await api("POST", `/partners/${p._id}/keys`, { publicKey: kit.newKeyPair().publicPem });
    const live = await api("PUT", `/partners/${p._id}`, { status: "live" });
    assert.equal(live.status, 200);
    assert.equal(live.body.status, "live");
    assert.equal(live.body.testKey, null);
    assert.equal((await Partner.findById(p._id)).whiteLabel.testKeyPair, undefined);
    assert.equal((await api("POST", `/partners/${p._id}/test-keypair`)).status, 409, "no test key for a live partner");
  });

  test("the private test key is never returned, in any response", async () => {
    const p = await fresh();
    const gen = await api("POST", `/partners/${p._id}/test-keypair`);
    assert.equal(gen.status, 201);
    const text = JSON.stringify([gen.body, (await api("GET", `/partners/${p._id}`)).body]);
    assert.ok(!/PRIVATE KEY|privateKey|cipherText|authTag/.test(text));
    assert.ok(gen.body.testKey.publicKey.includes("BEGIN PUBLIC KEY"));
  });

  test("the test link opens a real session; works only for a test partner on staging", async () => {
    const p = await fresh();
    await api("PUT", `/partners/${p._id}`, { enabled: true });
    await api("POST", `/partners/${p._id}/test-keypair`);
    assert.equal((await api("POST", `/partners/${p._id}/test-link`, {})).status, 409, "draft");
    await api("PUT", `/partners/${p._id}`, { status: "test" });

    process.env.WHITE_LABEL_ENV = "production";
    assert.equal((await api("POST", `/partners/${p._id}/test-link`, {})).status, 409, "not staging");
    process.env.WHITE_LABEL_ENV = "staging";

    const link = await api("POST", `/partners/${p._id}/test-link`, { name: "Rita Test", email: "rita@example.com" });
    assert.equal(link.status, 200, JSON.stringify(link.body));
    const [path, token] = link.body.url.split("#token=");
    assert.ok(path.endsWith(`/white-label/${p.slug}`));
    assert.equal(jwt.decode(token).exp - jwt.decode(token).iat, 300);

    const session = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token } });
    assert.equal(session.status, 200, JSON.stringify(session.body));
    assert.equal(session.body.user.name, "Rita Test");
    const again = await kit.call(env.base, "POST", "/api/white-label/session", { body: { token } });
    assert.equal(again.body.code, "token_reused");
  });

  test("a test link needs a test key and white label on", async () => {
    const p = await fresh();
    await api("PUT", `/partners/${p._id}`, { status: "test" });
    assert.equal((await api("POST", `/partners/${p._id}/test-link`, {})).status, 409);
    await api("PUT", `/partners/${p._id}`, { enabled: true });
    assert.equal((await api("POST", `/partners/${p._id}/test-link`, {})).status, 409);
  });

  test("the link base is only ever one of our own origins", async () => {
    const p = await fresh();
    await api("PUT", `/partners/${p._id}`, { enabled: true, status: "test" });
    await api("POST", `/partners/${p._id}/test-keypair`);
    const res = await api("POST", `/partners/${p._id}/test-link`, { baseUrl: "https://evil.example.com" });
    assert.equal(res.status, 200);
    assert.ok(!res.body.url.startsWith("https://evil.example.com"));
  });

  test("options list the fixed choices and the real specialties", async () => {
    const HealthcareCategory = require("../models/HealthcareCategory");
    const HealthcareSpecialty = require("../models/HealthcareSpecialty");
    const cat = await HealthcareCategory.create({ name: "Primary Care" });
    await HealthcareSpecialty.create({ categoryId: cat._id, name: "General Practitioner" });
    const res = await api("GET", "/options");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.services, ["video", "house-call", "in-clinic"]);
    assert.ok(res.body.specialties.includes("General Practitioner"));
  });
});
