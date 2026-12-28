import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DRAFT_ID_KEY,
  buildDraftPayload,
  clearDraftId,
  createRegisterDraftAutosave,
  draftSignature,
  draftUrl,
  getDraftId,
  isDraftEmail,
  newDraftId,
  sendDraft,
  sendDraftBeacon,
  shouldSendDraft,
} from "./registerDraft.js";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const memoryStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
};
const throwingStorage = {
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); },
};

const form = {
  name: " Asha Rao ",
  email: "asha@example.com",
  mobile: "+919876543210",
  password: "Str0ng!Passw0rd",
  country: "India",
  state: "Karnataka",
  city: "",
  terms: true,
  privacyConsent: true,
  hipaaConsent: true,
};

test("the payload holds only the draft fields: never the password or the consents", () => {
  const payload = buildDraftPayload(form, "id-1");
  assert.deepEqual(Object.keys(payload).sort(), ["city", "country", "draftId", "email", "mobile", "name", "state"]);
  assert.equal(payload.name, "Asha Rao");
  assert.ok(!JSON.stringify(payload).includes("Str0ng!Passw0rd"));
  assert.equal(payload.password, undefined);
});

test("isDraftEmail: only once the email looks real", () => {
  for (const ok of ["a@b.co", "asha.rao@example.com", " asha@example.in "]) assert.equal(isDraftEmail(ok), true, ok);
  for (const bad of ["", "asha", "asha@", "asha@example", "a b@example.com", "asha@example.c", null, undefined]) {
    assert.equal(isDraftEmail(bad), false, String(bad));
  }
});

test("shouldSendDraft: needs a valid email and a change since the last save", () => {
  const payload = buildDraftPayload(form, "id-1");
  assert.equal(shouldSendDraft(payload, ""), true);
  const sig = draftSignature(payload);
  assert.equal(shouldSendDraft(payload, sig), false, "unchanged");
  assert.equal(shouldSendDraft({ ...payload, city: "Bengaluru" }, sig), true);
  assert.equal(shouldSendDraft({ ...payload, email: "asha@" }, ""), false);
  assert.equal(draftSignature({ ...payload, draftId: "other" }), sig, "the draft id is not part of 'changed'");
});

test("getDraftId: one id per browser, kept in storage", () => {
  clearDraftId({ storage: memoryStorage() });
  const storage = memoryStorage();
  const first = getDraftId({ storage });
  assert.match(first, UUID_V4);
  assert.equal(storage.getItem(DRAFT_ID_KEY), first);
  assert.equal(getDraftId({ storage }), first);
});

test("getDraftId: an invalid stored value is replaced", () => {
  clearDraftId({ storage: memoryStorage() });
  const storage = memoryStorage();
  storage.setItem(DRAFT_ID_KEY, "garbage");
  assert.match(getDraftId({ storage }), UUID_V4);
});

test("getDraftId: blocked storage falls back to an id kept in memory for this page", () => {
  clearDraftId({ storage: throwingStorage });
  const a = getDraftId({ storage: throwingStorage });
  const b = getDraftId({ storage: throwingStorage });
  assert.match(a, UUID_V4);
  assert.equal(a, b);
  assert.match(getDraftId({ storage: null }), UUID_V4);
});

test("clearDraftId: the next signup gets a new id", () => {
  const storage = memoryStorage();
  const first = getDraftId({ storage });
  clearDraftId({ storage });
  assert.equal(storage.getItem(DRAFT_ID_KEY), null);
  assert.notEqual(getDraftId({ storage }), first);
});

test("newDraftId: v4 UUID with or without crypto.randomUUID", () => {
  assert.match(newDraftId(), UUID_V4);
  assert.match(newDraftId({ getRandomValues: (a) => a.fill(255) }), UUID_V4);
  assert.match(newDraftId(null), UUID_V4);
});

test("draftUrl: same origin by default, or the configured API base", () => {
  assert.equal(draftUrl(""), "/api/auth/register-draft");
  assert.equal(draftUrl("https://api.example.com/"), "https://api.example.com/api/auth/register-draft");
});

test("sendDraft: plain fetch, JSON body, no cookies; failures are swallowed", async () => {
  const calls = [];
  const ok = await sendDraft({ draftId: "x", email: "a@b.co" }, {
    base: "",
    fetchImpl: async (url, init) => { calls.push({ url, init }); return { ok: true }; },
  });
  assert.equal(ok, true);
  assert.equal(calls[0].url, "/api/auth/register-draft");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["Content-Type"], "application/json");
  assert.equal(calls[0].init.credentials, "omit");
  assert.deepEqual(JSON.parse(calls[0].init.body), { draftId: "x", email: "a@b.co" });

  assert.equal(await sendDraft({}, { fetchImpl: async () => { throw new Error("offline"); } }), false);
  assert.equal(await sendDraft({}, { fetchImpl: null }), false);
});

test("sendDraftBeacon: a Blob of type application/json, so express.json() parses it", async () => {
  const sent = [];
  const queued = sendDraftBeacon({ draftId: "x", email: "a@b.co", name: "Asha" }, {
    base: "",
    navigatorImpl: { sendBeacon: (url, body) => { sent.push({ url, body }); return true; } },
  });
  assert.equal(queued, true);
  assert.equal(sent[0].url, "/api/auth/register-draft");
  assert.ok(sent[0].body instanceof Blob);
  assert.equal(sent[0].body.type, "application/json");
  assert.deepEqual(JSON.parse(await sent[0].body.text()), { draftId: "x", email: "a@b.co", name: "Asha" });
});

test("sendDraftBeacon: falls back to fetch when sendBeacon is missing or refuses", () => {
  const fetched = [];
  const fetchImpl = async (url) => { fetched.push(url); return { ok: true }; };
  assert.equal(sendDraftBeacon({ email: "a@b.co" }, { base: "", navigatorImpl: {}, fetchImpl }), false);
  assert.equal(sendDraftBeacon({ email: "a@b.co" }, { base: "", navigatorImpl: { sendBeacon: () => false }, fetchImpl }), false);
  assert.equal(fetched.length, 2);
});

// ── Autosave (what Login.jsx uses) ─────────────────────────────────────────────
// Fake timers: the test decides when the 1.5 s debounce elapses.
// One save runs at a time, so a test that saves twice waits for the first one to finish.
const settle = () => new Promise((resolve) => setImmediate(resolve));
function harness() {
  const timers = new Map();
  let nextId = 1;
  const sent = [];
  const beacons = [];
  const autosave = createRegisterDraftAutosave({
    delayMs: 1500,
    getId: () => "draft-1",
    send: (payload) => sent.push(payload),
    beacon: (payload) => beacons.push(payload),
    setTimeoutImpl: (fn, ms) => { const id = nextId++; timers.set(id, { fn, ms }); return id; },
    clearTimeoutImpl: (id) => timers.delete(id),
  });
  const elapse = () => { const due = [...timers.values()]; timers.clear(); due.forEach((t) => t.fn()); };
  return { autosave, sent, beacons, timers, elapse };
}

test("autosave: sends once, 1.5 s after the last change (debounced)", () => {
  const h = harness();
  h.autosave.update({ ...form, name: "A" });
  h.autosave.update({ ...form, name: "As" });
  h.autosave.update({ ...form, name: "Asha" });
  assert.equal(h.timers.size, 1, "each change restarts the one timer");
  assert.equal([...h.timers.values()][0].ms, 1500);
  assert.equal(h.sent.length, 0);
  h.elapse();
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].name, "Asha");
  assert.equal(h.sent[0].draftId, "draft-1");
  assert.equal(h.sent[0].password, undefined);
});

test("autosave: closing the register view / unmounting sends the pending change immediately, not dropped", () => {
  const h = harness();
  h.autosave.update({ ...form, city: "Mysuru" });
  assert.equal(h.autosave.hasPending(), true);
  // What Login.jsx's effect cleanup does when the form closes or the page unmounts.
  assert.equal(h.autosave.flush(), true);
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].city, "Mysuru");
  assert.equal(h.timers.size, 0, "the debounce timer is cleared");
  assert.equal(h.autosave.hasPending(), false);
  h.elapse();
  assert.equal(h.sent.length, 1, "and it is not sent a second time");
});

test("autosave: flushing with nothing pending sends nothing", () => {
  const h = harness();
  assert.equal(h.autosave.flush(), false);
  h.autosave.update(form);
  h.elapse();
  assert.equal(h.autosave.flush(), false, "already sent");
  assert.equal(h.sent.length, 1);
});

test("autosave: an unchanged form is not sent again; a changed one is", async () => {
  const h = harness();
  h.autosave.update(form);
  h.elapse();
  await settle();
  h.autosave.update({ ...form, password: "Other!Passw0rd1", terms: false }); // not draft fields
  h.elapse();
  assert.equal(h.sent.length, 1);
  h.autosave.update({ ...form, mobile: "+14155550123" });
  h.elapse();
  assert.equal(h.sent.length, 2);
});

test("autosave: nothing is sent until the email looks real, including on close", () => {
  const h = harness();
  h.autosave.update({ ...form, email: "asha@exa" });
  h.elapse();
  h.autosave.update({ ...form, email: "asha@exam" });
  assert.equal(h.autosave.flush(), false);
  assert.equal(h.sent.length, 0);
});

test("autosave: pagehide sends the pending change as a beacon", () => {
  const h = harness();
  h.autosave.update({ ...form, state: "Kerala" });
  h.autosave.flush({ beacon: true });
  assert.equal(h.beacons.length, 1);
  assert.equal(h.beacons[0].state, "Kerala");
  assert.equal(h.sent.length, 0);
});

test("autosave: cancel (Send OTP) drops the pending change, so closing the view sends nothing", () => {
  const h = harness();
  h.autosave.update(form);
  h.autosave.cancel();
  assert.equal(h.timers.size, 0);
  assert.equal(h.autosave.flush(), false);
  h.elapse();
  assert.equal(h.sent.length, 0);
});

test("autosave: reset (account created) forgets the last save, so a new signup is sent again", async () => {
  const h = harness();
  h.autosave.update(form);
  h.elapse();
  await settle();
  h.autosave.reset();
  h.autosave.update(form);
  h.elapse();
  assert.equal(h.sent.length, 2);
});
