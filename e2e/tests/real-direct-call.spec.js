// Real-browser test of the DIRECT video call, like a real doctor and patient:
// two separate Chromium processes (separate profiles), fake camera and
// microphone, real WebRTC, real signaling, real TURN. Aimed at UAT:
//   see e2e/REAL-BROWSER-RUN.md  (PINs and links come from environment
//   variables only and are never printed).
//
// With no DVC_* variables and no E2E_BASE_URL it runs on the local test stack
// (default config) with a freshly created PIN room, as a dry run of the test itself.
//
// Results: test-results/real/<run>/summary.md, plus per browser the filtered
// console lines and the socket.io events seen on the wire.
import { test, expect, request } from "@playwright/test";
import { waitForVideoFlowing } from "../helpers/harness.js";
import { Party, newRun, realEnv, record, scrub, secondsSince, setSecrets, sleep } from "../helpers/realBrowsers.js";

// One worker runs them in order; a failing scenario does not skip the rest.

let env;
let local = false;
let run;

test.beforeAll(async ({ baseURL }) => {
  run = await newRun();
  if (process.env.DVC_URL_IN) {
    env = realEnv();
  } else if (!process.env.E2E_BASE_URL) {
    local = true;
    const api = await request.newContext({ baseURL });
    const login = await api.post("/api/auth/admin-login", {
      data: { email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD },
    });
    expect(login.ok(), `admin login failed: ${login.status()}`).toBeTruthy();
    const res = await api.post("/api/direct-video-room", { data: { note: "real browsers dry run", expiresInHours: 24 } });
    expect(res.ok(), `create PIN room failed: ${res.status()}`).toBeTruthy();
    const body = await res.json();
    const url = `${baseURL}/direct-video-call/${body.room.roomId}`;
    env = { urlIn: url, urlCo: url, doctorPin: body.doctorPin, patientPin: body.patientPin };
  } else {
    throw new Error("set DVC_URL_IN, DVC_URL_CO, DVC_DOCTOR_PIN and DVC_PATIENT_PIN");
  }
  setSecrets([env.doctorPin, env.patientPin]);
});

// The server tells a room "participant left" 30 s after a guest's socket drops.
// A scenario that starts inside that window would receive the PREVIOUS scenario's
// timer, so each one waits until the window is over (except where it is the point).
const SETTLE_MS = 35_000;
let lastEnd = 0;
async function settle() {
  const wait = lastEnd + SETTLE_MS - Date.now();
  if (lastEnd && wait > 0) await sleep(wait);
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

const deadMedia = (parties) =>
  parties.filter((p) => p.mediaDied()).map((p) => `${p.label} (${p.mediaOutcome()})`).join(", ");

function scenario(name, fn) {
  test(name, async () => {
    const parties = [];
    const mk = async (label, opts = {}) => {
      const p = await new Party(label, run).open({ headless: local, ...opts });
      parties.push(p);
      return p;
    };
    await settle();
    const started = Date.now();
    const notes = [];
    try {
      await fn({ mk, notes });
      record({ scenario: name, result: "PASS", seconds: secondsSince(started), notes: notes.join("; ") });
    } catch (e) {
      await Promise.all(parties.map((p) => p.screenshot(slug(name))));
      // A dead camera freezes the other side's video whatever the network does:
      // say so, so it is not read as the failure under test.
      const dead = deadMedia(parties);
      const msg = scrub(`${dead ? `[DEAD CAMERA/MIC: ${dead}] ` : ""}${e.message || e}`);
      record({ scenario: name, result: "FAIL", seconds: secondsSince(started), notes: `${msg.split("\n")[0].slice(0, 300)} | ${notes.join("; ")}` });
      throw new Error(msg);
    } finally {
      for (const p of parties) {
        await p.save(slug(name)).catch(() => {});
        await p.close();
      }
      lastEnd = Date.now();
    }
  });
}

// Doctor first, then the patient; returns once both see the other's video.
async function startCall(mk, notes, { doctorUrl = env.urlIn, patientUrl = env.urlIn, blackhole = false } = {}) {
  const doctor = await mk("doctor", { blackhole });
  const patient = await mk("patient", { blackhole });
  await doctor.joinWithPin(doctorUrl, env.doctorPin);
  const joined = Date.now();
  await patient.joinWithPin(patientUrl, env.patientPin);
  await Promise.all([
    waitForVideoFlowing(doctor.page, { timeoutMs: 60_000, label: "doctor" }),
    waitForVideoFlowing(patient.page, { timeoutMs: 60_000, label: "patient" }),
  ]);
  notes.push(`both flowing ${secondsSince(joined)}s after the patient joined`);
  return { doctor, patient };
}

async function expectLabels({ doctor, patient }, notes) {
  await expect.poll(async () => (await doctor.screen()).label, { timeout: 15_000, message: "doctor's label for the peer" }).not.toBe("");
  const d = (await doctor.screen()).label;
  const p = (await patient.screen()).label;
  notes.push(`labels: doctor sees "${d}", patient sees "${p}"`);
  expect(d, "doctor's label for the patient").toBe("Patient");
  expect(p, "patient's label for the doctor").toBe("Doctor");
}

const pinHeading = (page) => page.getByRole("heading", { name: "Enter your meeting PIN" });

// ── 0b. The doctor joins ALONE and waits 60 s (hypothesis A) ─────────────────
scenario("0b doctor alone for 60 s", async ({ mk, notes }) => {
  const doctor = await mk("doctor");
  await doctor.joinWithPin(env.urlIn, env.doctorPin);
  const t = Date.now();
  const samples = [];
  for (let i = 0; i <= 6; i++) {
    const s = await doctor.screen();
    samples.push(`${secondsSince(t)}s: title="${s.title}" sub="${s.sub.slice(0, 40)}" label="${s.label}"`);
    if (i < 6) await sleep(10_000);
  }
  const joined = doctor.seen("direct-room-joined");
  const resumed = joined.map((e) => e.summary.resumedCall);
  notes.push(`direct-room-joined x${joined.length}, resumedCall=[${resumed.join(",")}]`);
  notes.push(`first/last screen: ${samples[0]} -> ${samples[samples.length - 1]}`);
  const last = await doctor.screen();
  const hypothesisA = /Reconnecting/.test(last.title) && resumed.includes(true);
  notes.push(`hypothesis A (alone + "Reconnecting" + resumedCall true): ${hypothesisA ? "CONFIRMED" : "not seen"}`);
  notes.push(`join asked ${doctor.seen("join-direct-room", "out").length}x`);
  for (const s of samples) notes.push(s);
  expect(joined.length, "direct-room-joined never arrived").toBeGreaterThan(0);
  // A doctor alone is only waiting, for the patient: no "ready", no "Reconnecting", no "Guest".
  for (const sample of samples) {
    expect(sample, "a lone doctor must be told it is waiting").toContain('title="Waiting for the patient to join..."');
    expect(sample).toContain('label="Waiting for the patient"');
  }
});

// ── 0c. The doctor alone refreshes (a "resumed" join with nobody else there) ──
scenario("0c doctor alone, then refreshes, waits 30 s", async ({ mk, notes }) => {
  const doctor = await mk("doctor");
  await doctor.joinWithPin(env.urlIn, env.doctorPin);
  await sleep(5_000);
  await doctor.page.reload({ waitUntil: "domcontentloaded" });
  await doctor.clickJoin();
  await sleep(30_000);
  const s = await doctor.screen();
  const joined = doctor.seen("direct-room-joined").map((e) => e.summary.resumedCall);
  notes.push(`direct-room-joined resumedCall=[${joined.join(",")}]`);
  notes.push(`screen after 30 s alone: title="${s.title}" sub="${s.sub.slice(0, 45)}" label="${s.label}"`);
  const hypothesisA = /Reconnecting/.test(s.title) && joined.includes(true);
  notes.push(`hypothesis A (alone, rejoined with the same session -> "Reconnecting"): ${hypothesisA ? "CONFIRMED" : "not seen"}`);
  expect(joined.includes(true), "the refresh should be a resumed join").toBe(true);
  expect(s.title, "a resumed but lone doctor must be told it is waiting").toBe("Waiting for the patient to join...");
  expect(s.label).toBe("Waiting for the patient");
});

// ── 0. Redirect probe: does the PIN session survive .co -> .in ───────────────
scenario("0 redirect probe (.co link)", async ({ mk, notes }) => {
  const patient = await mk("patient");
  await patient.goto(env.urlCo);
  const chain = [...new Set(patient.redirects.map((u) => new URL(u).host))];
  notes.push(`hosts visited: ${chain.join(" -> ")}`);
  const start = await patient.origin();
  notes.push(`final origin after opening the .co link: ${new URL(start).host}`);
  await patient.enterPin(env.patientPin);
  const keys = await patient.page.evaluate(() => Object.keys(localStorage).map((k) => k.replace(/[0-9a-f]{8,}/gi, "<id>")));
  notes.push(`localStorage keys after PIN (names only): ${keys.join(", ")}`);
  notes.push(`origin still ${new URL(await patient.origin()).host} after the PIN`);
  // Same profile: the link again.
  await patient.goto(env.urlCo);
  const again = await Promise.race([
    patient.page.locator(".dvcall-pin-boxes").waitFor({ timeout: 8_000 }).then(() => "asks for the PIN again", () => null),
    patient.page.getByRole("button", { name: /Join now|^Join/ }).first().waitFor({ timeout: 8_000 }).then(() => "goes straight to Join (session kept)", () => null),
  ]).then((v) => v ?? "neither screen within 8 s");
  notes.push(`the .co link again in the same profile: ${again}`);
  await patient.goto(env.urlIn);
  const other = await Promise.race([
    patient.page.locator(".dvcall-pin-boxes").waitFor({ timeout: 8_000 }).then(() => "asks for the PIN", () => null),
    patient.page.getByRole("button", { name: /Join now|^Join/ }).first().waitFor({ timeout: 8_000 }).then(() => "goes straight to Join", () => null),
  ]).then((v) => v ?? "neither screen within 8 s");
  notes.push(`the .in link in the same profile: ${other}`);
});

// ── 1. Doctor joins, then patient ────────────────────────────────────────────
scenario("1 doctor then patient: video both ways, labels", async ({ mk, notes }) => {
  const pair = await startCall(mk, notes);
  await expectLabels(pair, notes);
  const { doctor, patient } = pair;
  notes.push(`direct-room-joined: doctor x${doctor.seen("direct-room-joined").length}, patient x${patient.seen("direct-room-joined").length}`);
});

// ── 2. Patient refresh and rejoin ────────────────────────────────────────────
async function refreshAndRejoin(party, pin, notes) {
  const t = Date.now();
  await party.page.reload({ waitUntil: "domcontentloaded" });
  const next = await Promise.race([
    party.page.locator(".dvcall-pin-boxes").waitFor({ timeout: 20_000 }).then(() => "pin", () => null),
    party.page.getByRole("button", { name: /Join now|^Join/ }).first().waitFor({ timeout: 20_000 }).then(() => "join", () => null),
  ]);
  if (next === null) throw new Error("after the refresh: neither the PIN form nor the Join button appeared");
  if (next === "pin") {
    notes.push(`${party.label}: the PIN was asked again after the refresh`);
    await party.enterPin(pin);
  }
  await party.clickJoin();
  return t;
}

scenario("2 patient refresh then rejoin: doctor not kicked", async ({ mk, notes }) => {
  const pair = await startCall(mk, notes);
  const { doctor, patient } = pair;
  const t = await refreshAndRejoin(patient, env.patientPin, notes);
  await Promise.all([
    waitForVideoFlowing(patient.page, { timeoutMs: 60_000, label: "patient after refresh" }),
    waitForVideoFlowing(doctor.page, { timeoutMs: 60_000, label: "doctor after patient refresh" }),
  ]);
  notes.push(`video back ${secondsSince(t)}s after the refresh`);
  expect(doctor.seen("direct-duplicate-session").length + doctor.seen("direct-session-superseded").length, "doctor was told to leave").toBe(0);
  await expect(pinHeading(doctor.page)).toHaveCount(0);
  await expectLabels(pair, notes);
});

// ── 3. Doctor refresh and rejoin ─────────────────────────────────────────────
scenario("3 doctor refresh then rejoin: patient not kicked", async ({ mk, notes }) => {
  const pair = await startCall(mk, notes);
  const { doctor, patient } = pair;
  const t = await refreshAndRejoin(doctor, env.doctorPin, notes);
  await Promise.all([
    waitForVideoFlowing(doctor.page, { timeoutMs: 60_000, label: "doctor after refresh" }),
    waitForVideoFlowing(patient.page, { timeoutMs: 60_000, label: "patient after doctor refresh" }),
  ]);
  notes.push(`video back ${secondsSince(t)}s after the refresh`);
  expect(patient.seen("direct-duplicate-session").length + patient.seen("direct-session-superseded").length, "patient was told to leave").toBe(0);
  await expect(pinHeading(patient.page)).toHaveCount(0);
  await expectLabels(pair, notes);
});

// ── 4. Network cut on the patient: 10 s ──────────────────────────────────────
scenario("4 patient network cut 10 s: time to video recovery", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes);
  await patient.context.setOffline(true);
  await sleep(10_000);
  await patient.context.setOffline(false);
  const t = Date.now();
  await Promise.all([
    waitForVideoFlowing(patient.page, { timeoutMs: 90_000, label: "patient after the cut" }).then(() => notes.push(`patient video back ${secondsSince(t)}s after the network returned`)),
    waitForVideoFlowing(doctor.page, { timeoutMs: 90_000, label: "doctor after the cut" }).then(() => notes.push(`doctor video back ${secondsSince(t)}s after the network returned`)),
  ]);
  notes.push(`patient events after the cut: joined x${patient.seen("direct-room-joined").length}, join sent x${patient.seen("join-direct-room", "out").length}`);
});

// ── 5. Takeover by a third browser with the doctor PIN ───────────────────────
scenario("5 takeover: third browser with the doctor PIN", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes);
  // The doctor's own join may itself have been a takeover of the previous scenario's
  // leftover seat; the server refuses a second takeover within 10 s by design.
  await sleep(11_000);
  const third = await mk("doctor-device-2");
  const t = Date.now();
  await third.joinWithPin(env.urlIn, env.doctorPin); // enterPin takes the seat over
  await expect(doctor.page.getByText("This call continued on another device", { exact: false })).toBeVisible({ timeout: 30_000 });
  notes.push(`old doctor tab showed the notice ${secondsSince(t)}s after the takeover started`);
  await expect(pinHeading(doctor.page)).toBeVisible({ timeout: 15_000 });
  const noticeAt = (Date.now() - run.t0) / 1000;
  await sleep(10_000);
  const sentAfter = doctor.events.filter((e) => e.dir === "out" && e.t > noticeAt && /^direct-(video-|ice-|call-connected|camera)/.test(e.name));
  notes.push(`signaling the old tab sent in the 10 s after the notice: ${sentAfter.length}`);
  expect(sentAfter.length, "the old tab kept signaling").toBe(0);
  await Promise.all([
    waitForVideoFlowing(third.page, { timeoutMs: 60_000, label: "new doctor device" }),
    waitForVideoFlowing(patient.page, { timeoutMs: 60_000, label: "patient after takeover" }),
  ]);
  notes.push(`new device and patient flowing ${secondsSince(t)}s after the takeover started`);
});

// ── 6. .co versus .in ────────────────────────────────────────────────────────
for (const [tag, doctorUrl, patientUrl] of [
  ["6a both from the .co link", () => env.urlCo, () => env.urlCo],
  ["6b both from the .in link", () => env.urlIn, () => env.urlIn],
  ["6c doctor from .co, patient from .in", () => env.urlCo, () => env.urlIn],
]) {
  scenario(`${tag}: labels and status`, async ({ mk, notes }) => {
    const pair = await startCall(mk, notes, { doctorUrl: doctorUrl(), patientUrl: patientUrl() });
    notes.push(`origins: doctor ${new URL(await pair.doctor.origin()).host}, patient ${new URL(await pair.patient.origin()).host}`);
    await expectLabels(pair, notes);
    const d = await pair.doctor.screen();
    const p = await pair.patient.screen();
    notes.push(`banners: doctor "${d.banner.slice(0, 60)}", patient "${p.banner.slice(0, 60)}"`);
  });
}

// ── 7. A second browser takes a role within 30 s of the first one leaving ────
// The first browser's leave timer must not tell the other side "left" while the
// role is held again by the new browser (it did on UAT/production: label "Guest").
scenario("7 doctor reopens in a NEW browser within 30 s: patient must not be told 'left'", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes);
  await sleep(11_000); // the server refuses a second takeover within 10 s (the doctor's own join may have been one)
  await doctor.close(); // like closing the window: the socket just drops
  const doctor2 = await mk("doctor-new-browser");
  await doctor2.joinWithPin(env.urlIn, env.doctorPin);
  const back = (Date.now() - run.t0) / 1000;
  await Promise.all([
    waitForVideoFlowing(doctor2.page, { timeoutMs: 60_000, label: "new doctor browser" }),
    waitForVideoFlowing(patient.page, { timeoutMs: 60_000, label: "patient after the doctor came back" }),
  ]);
  await sleep(40_000); // past the 30 s leave timer of the FIRST doctor browser
  const lefts = patient.events.filter((e) => e.name === "direct-participant-left" && e.t > back);
  notes.push(`patient got direct-participant-left after the doctor was back: ${lefts.length} ${lefts.map((e) => e.summary.reason).join(",")}`);
  const ds = await doctor2.screen();
  const ps = await patient.screen();
  notes.push(`40 s later: doctor sees label "${ds.label}" title "${ds.title}"; patient sees label "${ps.label}" title "${ps.title}"`);
  expect(lefts.length, "the patient was told the doctor left although the doctor is back").toBe(0);
  await waitForVideoFlowing(patient.page, { timeoutMs: 15_000, label: "patient still has video" });
});

// ── 8. Fast recovery after a network change ──────────────────────────────────
// A switch of network is simulated with context.setOffline (the page gets the
// "offline"/"online" events and its websocket and polling requests fail).
// Limit of this test: both browsers share this machine and the media goes over
// loopback, so setOffline does not necessarily break the media path itself. What
// it measures reliably is how long the SIGNALING takes to come back (a new
// confirmed join) and when remote video is flowing again; a real WiFi <-> mobile
// switch still has to be tried by hand (see the checklist).
const nowSec = () => (Date.now() - run.t0) / 1000;
const recoveryStarts = (party) => party.console.filter((l) => /\[network-recovery\] start/.test(l)).length;

// Seconds from `fromMs` until each party has a NEW confirmed join and both have video.
async function recoveryAfter(parties, fromMs, label, notes, { limitMs = 60_000, joinParties = parties } = {}) {
  const fromSec = (fromMs - run.t0) / 1000;
  const waits = joinParties.map(async (p) => {
    
    await expect
      .poll(() => p.events.filter((e) => e.name === "direct-room-joined" && e.dir === "in" && e.t >= fromSec).length, {
        timeout: limitMs,
        message: `${p.label}: no new confirmed join after the network came back (${label})`,
      })
      .toBeGreaterThan(0);
    return secondsSince(fromMs);
  });
  const joinSecs = await Promise.all(waits);
  await Promise.all(parties.map((p) => waitForVideoFlowing(p.page, { timeoutMs: limitMs, label: `${p.label} ${label}` })));
  const total = secondsSince(fromMs);
  notes.push(`${label}: join confirmed after ${joinSecs.join("/")} s, video flowing after ${total} s`);
  return total;
}

scenario("8 patient offline 4 s then online: video back in under 10 s", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes, { blackhole: true });
  await sleep(3000);
  patient.blackholeNow();
  await patient.context.setOffline(true);
  await sleep(4000);
  const back = Date.now();
  await patient.context.setOffline(false);
  const secs = await recoveryAfter([patient, doctor], back, "patient network back", notes, { joinParties: [patient] });
  notes.push(`recovery runs: patient ${recoveryStarts(patient)}, doctor ${recoveryStarts(doctor)}`);
  expect(secs, "seconds from the network coming back until video flows").toBeLessThan(10);
});

scenario("8b both sides offline and online at the same time (glare)", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes, { blackhole: true });
  await sleep(3000);
  doctor.blackholeNow();
  patient.blackholeNow();
  await Promise.all([doctor.context.setOffline(true), patient.context.setOffline(true)]);
  await sleep(4000);
  const back = Date.now();
  await Promise.all([doctor.context.setOffline(false), patient.context.setOffline(false)]);
  const secs = await recoveryAfter([patient, doctor], back, "both back", notes);
  notes.push(`recovery runs: patient ${recoveryStarts(patient)}, doctor ${recoveryStarts(doctor)}`);
  await Promise.all([doctor, patient].map(async (p) => expect((await p.screen()).title, `${p.label} is not stuck`).not.toMatch(/Reconnecting|Connecting/)));
  expect(secs, "seconds until video flows on both sides").toBeLessThan(15);
});

// The old server sockets of the storm time out up to 25 s later and a wrong
// "participant left" follows 30 s after that, so the checks wait past 60 s.
const AFTER_STORM_MS = 65_000;

scenario("8d storm: 5 offline/online flips in 20 s, then recovery", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes, { blackhole: true });
  await sleep(3000);
  // First one clean drop and one half-open drop, each waited out: the order that
  // used to hand out a socket id the server was still holding.
  const dropsStart = Date.now();
  const joins = () => patient.seen("direct-room-joined").length;
  for (const halfOpen of [false, true]) {
    const before = joins();
    const sockets = patient.wsProxies.length;
    patient.dropSocket({ halfOpen });
    await expect.poll(joins, { timeout: 30_000, message: "patient rejoins after a drop" }).toBeGreaterThan(before);
    await expect.poll(() => patient.wsProxies.length, { timeout: 30_000, message: "patient back on a websocket" }).toBeGreaterThan(sockets);
    await sleep(2000);
  }
  const startsBefore = recoveryStarts(patient);
  const stormStart = Date.now();
  for (let i = 0; i < 5; i++) {
    patient.blackholeNow();
    await patient.context.setOffline(true);
    await sleep(2000);
    await patient.context.setOffline(false);
    await sleep(2000);
  }
  const last = Date.now();
  // Judged at the end, so that the signaling checks run even if video did not come back.
  const video = await recoveryAfter([patient, doctor], last - 4000, "after the storm", notes, { limitMs: 60_000, joinParties: [patient] })
    .then((secs) => ({ secs }), (error) => ({ error }));
  const elapsed = (Date.now() - stormStart) / 1000;
  const starts = recoveryStarts(patient) - startsBefore;
  await sleep(Math.max(0, last + AFTER_STORM_MS - Date.now()));

  // Signaling: nobody was told the patient left, and the patient still receives.
  const lefts = doctor.events.filter((e) => e.name === "direct-participant-left" && e.t >= (dropsStart - run.t0) / 1000);
  notes.push(`doctor got direct-participant-left: ${lefts.length}`);
  expect(lefts.length, "the doctor was told the patient left").toBe(0);
  const toggledAt = nowSec();
  await doctor.page.getByRole("button", { name: /^(Mute|Unmute)/i }).first().click();
  await expect
    .poll(() => patient.events.filter((e) => e.name === "direct-media-state" && e.dir === "in" && e.t >= toggledAt).length, {
      timeout: 10_000,
      message: "the patient receives nothing from the server any more",
    })
    .toBeGreaterThan(0);
  notes.push("signaling checks passed");

  // Media, reported on its own.
  expect(deadMedia([doctor, patient]), "DEAD CAMERA/MIC (separate from the signaling checks, which passed)").toBe("");
  if (video.error) throw video.error;
  await waitForVideoFlowing(patient.page, { timeoutMs: 15_000, label: "patient 65 s after the storm" });
  notes.push(`storm lasted ${elapsed.toFixed(0)} s; patient recovery runs ${starts} (limit: 1 per 10 s => ${Math.floor(elapsed / 10) + 1})`);
  expect(starts, "recovery runs must not exceed one per 10 s").toBeLessThanOrEqual(Math.floor(elapsed / 10) + 1);
  expect(video.secs).toBeLessThan(30);
});

// 8c. A network switch with NO offline/online event (the usual WiFi -> mobile case):
// the old websocket goes half-open and only navigator.connection reports a change.
// The change event is dispatched by the test (Chromium has no way to switch network
// here). With the fast-recovery flag off nothing reacts until the socket's own ping
// timeout (about 25 s); with it on the socket is probed and replaced at once.
scenario("8c network change without offline/online event: video back in under 10 s", async ({ mk, notes }) => {
  const { doctor, patient } = await startCall(mk, notes, { blackhole: true });
  await sleep(3000);
  patient.blackholeNow();
  await sleep(2000);
  const changed = Date.now();
  await patient.page.evaluate(() => navigator.connection?.dispatchEvent(new Event("change")));
  const secs = await recoveryAfter([patient, doctor], changed, "connection change", notes, { joinParties: [patient] });
  notes.push(`recovery runs: patient ${recoveryStarts(patient)}`);
  expect(secs, "seconds from the connection change until video flows").toBeLessThan(10);
});
