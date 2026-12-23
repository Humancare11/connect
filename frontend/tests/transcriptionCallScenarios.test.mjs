// Whole calls, one kind of trouble each: two real engines (doctor hears English, patient hears Hindi) over the simulated call of the soak
// (tests/soak/simSoak.mjs: fake Azure, fake call server and saved lines, fake clock). After every scenario the same rule is checked for
// both listeners: subtitle = spoken text = the translation in the saved transcript, no line lost and none twice.
// Invented sentences only. Run: node --test tests/transcriptionCallScenarios.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createSimCall } from "./soak/simSoak.mjs";
import { scriptLine } from "./soak/soakCore.mjs";
import { settle } from "./helpers/fakeClock.mjs";

const DESKTOP = { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36", wakeLock: { request: async () => ({ release: async () => {}, addEventListener() {} }) } };
const ES = "Frase de prueba";
const samples = (level) => Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / 10) * level);
const LOUD = samples(0.2), QUIET = samples(0.001);
const chunk = (loud) => ({ inputBuffer: { getChannelData: () => (loud ? LOUD : QUIET).slice() } });

async function call() {
  const c = createSimCall({ terms: true });
  const said = []; // { role, text, tr }
  const lang = { doctor: "en", patient: "hi" };
  const seen = { doctor: [], patient: [] }; // per listener, over all its pages: { id, text, sub, backfilled }
  const pages = { doctor: [], patient: [] };
  let n = 0;
  function open(role) {
    const side = (c.sides[role] = c.makeSide(role, { nav: DESKTOP }));
    pages[role].push(side);
    side.engine.subscribe((st) => {
      for (const e of st.transcript) if (e.who === "peer" && !seen[role].some((x) => x.id === e.id)) seen[role].push({ id: e.id, text: e.text, backfilled: Boolean(e.backfilled), sub: null });
      const s = st.subtitle;
      if (s && s.final) { const row = seen[role].find((x) => x.id === s.id); if (row) row.sub = s.text; }
    });
    return side;
  }
  async function begin(role) {
    const side = c.sides[role];
    side.engine.unlockAudio();
    await side.engine.start();
    side.engine.setCallConnected(true);
    await settle();
    side.engine.setReadLanguage(lang[role]);
  }
  const page = async (role) => { open(role); await begin(role); };
  open("doctor"); open("patient"); await begin("doctor"); await begin("patient");
  await c.clock.advance(1000);
  // time passes with both microphones open (level: how loud each one is)
  async function talk(ms, loud = []) {
    for (let k = 0; k < Math.round(ms / 100); k++) {
      for (const role of ["doctor", "patient"]) { const p = c.sides[role].proc; if (p && p.onaudioprocess && !c.sides[role].gone) p.onaudioprocess(chunk(loud.includes(role))); }
      await c.clock.advance(100);
    }
  }
  const nextLine = (role) => { do n += 1; while (scriptLine(n).speaker !== role); const l = scriptLine(n); return { ...l, tr: { ...l.tr, es: `${ES} ${n}` } }; };
  function heard(role, l) {
    const rec = c.liveRec(c.sides[role]);
    assert.ok(rec, `${role} has a running recognizer`);
    rec.finish(l.text, l.tr, { lang: l.lang, conf: 0.9, durationMs: l.durationMs });
    said.push({ role, text: l.text, tr: l.tr, listenerLang: lang[c.other(role)] });
  }
  async function say(role, { rest = 3000, before = null } = {}) {
    const l = nextLine(role);
    await talk(l.durationMs, [role]);
    if (before) await before();
    heard(role, l);
    await talk(rest);
    return l;
  }
  const realVoiceMuted = (role) => c.sides[role].elements[0].muted;
  // The rule, for both listeners. Missed lines fetched after a drop are text only: never spoken.
  async function verify() {
    await talk(30000);
    for (const role of ["doctor", "patient"]) {
      const lines = said.filter((l) => l.role === c.other(role));
      const saved = c.store.filter((l) => l.role === c.other(role));
      assert.deepEqual(saved.map((l) => l.original), lines.map((l) => l.text), `${role} listens: every line is saved once, in order`);
      const got = seen[role];
      assert.deepEqual(got.map((g) => g.text).sort(), lines.map((l) => l.text).sort(), `${role}: every line arrived, none twice`);
      const spoken = pages[role].flatMap((p) => p.spoken);
      const live = got.filter((g) => !g.backfilled);
      const want = [];
      for (const g of live) {
        const line = lines.find((l) => l.text === g.text), row = saved.find((s) => s.original === g.text);
        const text = line.tr[line.listenerLang];
        assert.equal(row.translations[line.listenerLang] ?? row.original, text, `${role}: saved translation of "${g.text}"`);
        assert.ok(g.sub && g.sub.endsWith(text), `${role}: subtitle "${g.sub}" is the saved text "${text}"`); // (two quick lines share one subtitle)
        want.push(text);
      }
      assert.deepEqual(spoken, want, `${role}: what was spoken is exactly the subtitles, once each and in order`);
    }
    for (const s of Object.values(c.sides)) await s.engine.stop();
  }
  return { ...c, said, lang, seen, pages, page, talk, say, heard, nextLine, realVoiceMuted, verify };
}

test("a plain call: both people talk in turn", async () => {
  const t = await call();
  for (let i = 0; i < 4; i++) { await t.say("doctor"); await t.say("patient"); }
  assert.equal(t.realVoiceMuted("doctor"), true); assert.equal(t.realVoiceMuted("patient"), true);
  await t.verify();
});

test("mute right after speaking: the sentence recognized after the press is still shown, spoken and saved", async () => {
  const t = await call();
  for (let i = 0; i < 3; i++) {
    await t.say("doctor", { before: async () => { t.sides.doctor.engine.setMuted(true); await t.talk(400); } });
    t.sides.doctor.engine.setMuted(false);
    await t.say("patient");
  }
  await t.verify();
});

test("mute / unmute 30 times: the recognizer is never restarted for it, and every sentence in between arrives", async () => {
  const t = await call();
  await t.say("patient");
  const recognizers = t.sides.doctor.sdk.log.recognizers.length;
  for (let i = 0; i < 30; i++) {
    t.sides.doctor.engine.setMuted(true); await t.talk(i % 3 ? 200 : 1500);
    t.sides.doctor.engine.setMuted(false); await t.talk(200);
    if (i % 5 === 4) await t.say("doctor");
  }
  assert.equal(t.sides.doctor.sdk.log.recognizers.length, recognizers);
  await t.verify();
});

test("the doctor's tab is hidden for 5 minutes on a desktop: nothing pauses, lines go both ways and are spoken", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  t.sides.doctor.setHidden(true);
  for (let i = 0; i < 27; i++) {
    await t.say(i % 2 ? "doctor" : "patient", { rest: 8600 });
    assert.equal(t.sides.doctor.engine.getState().translationPaused, null);
    assert.equal(t.realVoiceMuted("doctor"), true, "the doctor keeps hearing the translated voice");
  }
  t.sides.doctor.setHidden(false);
  await t.say("doctor"); await t.say("patient");
  await t.verify();
});

test("a socket drop and re-join on each side: lines said meanwhile come once, as missed text", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  for (const role of ["patient", "doctor"]) {
    const s = t.sides[role];
    s.connected = false; s.inRoom = false; s.receive("disconnect", "transport close");
    await t.say("doctor"); await t.say("patient");
    s.connected = true; s.receive("connect"); await t.talk(600);
    s.inRoom = true; s.engine.onRoomJoined(); t.sides[t.other(role)].receive("peer-joined", {});
    await t.say("doctor"); await t.say("patient");
  }
  await t.verify();
});

test("a long call: the token is renewed before it runs out, and 429 from our server until it runs out pauses the translation, which then recovers", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  await t.talk(11 * 60000); // the first token (600 s) has run out by now
  assert.ok(t.sides.doctor.tokenGets >= 2, "renewed");
  await t.say("doctor"); await t.say("patient");
  // our server answers 429 until the last good token has run out, then Azure closes the recognizer
  t.sides.doctor.refuseTokens = true;
  await t.talk(5 * 60000);
  await t.say("doctor"); await t.say("patient"); // the old token still works: nobody notices
  await t.talk(5 * 60000);
  t.liveRec(t.sides.doctor).fail("Authentication error (401)", 1);
  await t.talk(15000);
  assert.ok(t.sides.doctor.tokensRefused >= 1, "the 429 happened");
  assert.equal(t.sides.doctor.engine.getState().translationPaused, "retrying");
  assert.equal(t.realVoiceMuted("patient"), false, "the patient hears the doctor's real voice meanwhile");
  t.sides.doctor.refuseTokens = false;
  await t.talk(130000);
  assert.equal(t.sides.doctor.engine.getState().translationPaused, null);
  assert.equal(t.realVoiceMuted("patient"), true, "translated again");
  await t.say("doctor"); await t.say("patient");
  await t.verify();
});

test("the patient changes the language in the middle of the call (Hindi -> Spanish -> Hindi): each line in the language of its moment", async () => {
  const t = await call();
  const pick = async (code) => { t.sides.patient.engine.setReadLanguage(code); t.lang.patient = code; await t.talk(3000); };
  await t.say("doctor"); await t.say("patient");
  await pick("es");
  await t.say("doctor"); await t.say("patient"); await t.say("doctor");
  assert.ok(t.sides.patient.spoken.some((x) => x.startsWith(ES)), "Spanish was spoken");
  await pick("hi");
  await t.say("doctor"); await t.say("patient");
  await t.verify();
});

test("both people speak at once: each hears the other, nothing is lost", async () => {
  const t = await call();
  for (let i = 0; i < 5; i++) {
    const a = t.nextLine("doctor"), b = t.nextLine("patient");
    await t.talk(2600, ["doctor", "patient"]);
    t.heard("doctor", a); t.heard("patient", b);
    await t.talk(4000);
  }
  await t.verify();
});

// leaves = the page is closed; a new page (refresh or rejoin) starts with nothing
async function away(t, role, ms) {
  const s = t.sides[role];
  s.connected = false; s.inRoom = false; s.gone = true;
  const other = t.sides[t.other(role)];
  if (ms > 10000) other.engine.setCallConnected(false);
  await s.engine.stop();
  await t.talk(ms);
  await t.page(role);
  if (ms > 10000) other.engine.setCallConnected(true);
  other.receive("peer-joined", {}); t.sides[role].receive("peer-joined", {});
  await t.talk(3000);
}

test("the patient refreshes the page in the middle of the call: the translation goes on by itself in both directions", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  await away(t, "patient", 3000);
  await t.say("doctor"); await t.say("patient"); await t.say("doctor");
  assert.equal(t.realVoiceMuted("doctor"), true); assert.equal(t.realVoiceMuted("patient"), true);
  await t.verify();
});

test("the doctor leaves for 3 minutes and joins again: my recognizer rests meanwhile, then both directions work", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  await away(t, "doctor", 180000);
  await t.say("patient"); await t.say("doctor"); await t.say("patient");
  assert.equal(t.realVoiceMuted("doctor"), true); assert.equal(t.realVoiceMuted("patient"), true);
  await t.verify();
});

test("the recognizer fails: the other person hears the real voice, then translation recovers by itself", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  t.sides.doctor.sdk.failStart = true;
  t.liveRec(t.sides.doctor).fail("connection lost", 4);
  await t.talk(12000);
  assert.equal(t.realVoiceMuted("patient"), false, "the real voice is back");
  t.sides.doctor.sdk.failStart = false;
  await t.talk(60000);
  assert.equal(t.realVoiceMuted("patient"), true, "translated again");
  await t.say("doctor"); await t.say("patient");
  await t.verify();
});

test("the voice fails: that listener hears the real voice (the line stays as subtitle and in the transcript), then the voice recovers", async () => {
  const t = await call();
  await t.say("doctor"); await t.say("patient");
  t.sides.patient.voiceFails = true;
  const l = await t.say("doctor", { rest: 2000 }); // (one failed sentence: the real voice for at most 5 s)
  assert.equal(t.realVoiceMuted("patient"), false, "the real voice is back");
  assert.ok(t.seen.patient.find((x) => x.text === l.text).sub.endsWith(l.tr.hi), "the line is on screen");
  t.sides.patient.voiceFails = false;
  await t.talk(30000);
  assert.equal(t.realVoiceMuted("patient"), true, "translated voice again");
  t.sides.patient.spoken.push(l.tr.hi); // the one line that could not be spoken, in its place; the rest must match exactly
  await t.say("doctor"); await t.say("patient");
  await t.verify();
});
