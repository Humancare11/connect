// Browser test of video links on both sides: the REAL site, partner routes and Direct Video routes over an in-memory
// MongoDB. The call itself is not made here.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { findBrowser } from "../adminAppointments/helpers.mjs";

const require = createRequire(import.meta.url);
let chromium, createServer, startApiServer, startSite, signIn, BROWSER_ARGS, skip = "";
try {
  ({ chromium } = require("playwright-core"));
  ({ createServer } = await import("vite"));
  ({ startApiServer } = await import("./apiServer.mjs"));
  ({ startSite, signIn, BROWSER_ARGS } = await import("./site.mjs"));
  if (!findBrowser()) skip = "no Chromium found (npx playwright install chromium, or set CHROME_PATH)";
} catch (error) { skip = `missing dependency: ${String(error.message).split("\n")[0]}`; }

describe("video links", { skip: skip || false }, () => {
  let api, site, browser, team, partner, partnerContext, id;
  const errors = [], BASE = "/admin-dashboard/partner-cases";
  const see = (p, t) => p.getByText(t).first().waitFor();
  const button = (p, name) => p.getByRole("button", { name, exact: true });
  const shot = (p, name) => (process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }) : null);
  const room = async () => { const c = await api.PartnerCase.findById(id).lean(); return api.DirectVideoRoom.findOne({ roomId: c.portal.rooms.find((r) => !r.old).roomId }).lean(); };
  before(async () => {
    api = await startApiServer();
    process.env.PARTNER_PORTAL_V2 = "true"; process.env.PARTNER_PORTAL_VIDEO = "true";
    [site, browser] = await Promise.all([startSite(createServer, api.url), chromium.launch({ executablePath: findBrowser(), args: BROWSER_ARGS })]);
    process.env.FRONTEND_URL = site.url;
    partnerContext = await signIn(browser, site.url, "meera@x.example", { permissions: ["clipboard-read", "clipboard-write"] });
    team = await (await signIn(browser, site.url, "admin@x.example", { permissions: ["clipboard-read", "clipboard-write"] })).newPage();
    partner = await partnerContext.newPage();
    for (const p of [team, partner]) { p.setDefaultTimeout(60000); p.on("pageerror", (e) => errors.push(e.message)); }
    id = await api.make({ name: "Anna Kowalski", stage: "approved", at: Date.now() + 100 * api.HOUR });
    await team.goto(`${BASE}/${id}`); await see(team, "The partner approved. Confirm the visit");
    await partner.goto(`/partner-dashboard/cases/${id}`); await see(partner, "We are setting up the visit");
    for (const p of [team, partner]) p.setDefaultTimeout(15000);
  }, { timeout: 180000 });
  after(async () => { await browser?.close(); await site?.close(); await api?.close(); });

  test("confirm first: both sides see from when the link can be made", async () => {
    await button(team, "Paste a link instead").waitFor();
    await button(team, "Confirm the visit").click();
    await see(team, "The visit is booked");
    await see(team, /The video link can be made from .* \(India time\), 48 hours before the visit\./);
    assert.equal(await button(team, "Make the video link").count(), 0);
    await partner.reload();
    await see(partner, /The video link can be made from .* \(your time\), 48 hours before the visit\./);
    assert.equal(await partner.locator(".hp-room").count(), 0);
  });

  test("make the link: one after two presses, and the partner sends it with the PIN", async () => {
    await api.PartnerCase.updateOne({ _id: id }, { $set: { "portal.offer.at": new Date(Date.now() + 5 * api.HOUR) } });
    await team.goto(BASE);
    await team.locator("tr", { hasText: "Anna Kowalski" }).getByRole("link", { name: "Make video link" }).click();
    await button(team, "Make the video link").dblclick();
    await see(team, "The video link is ready");
    assert.equal(await api.DirectVideoRoom.countDocuments(), 1);
    // Both PINs show by themselves, next to the full link and its end.
    const r = await room(), box = (p, name) => p.getByRole("group", { name, exact: true }), digits = async (p, name) => { await box(p, name).locator("strong").waitFor(); return box(p, name).locator("strong").innerText(); };
    const copied = async (p, from, name) => { await from.getByRole("button", { name, exact: true }).click(); await from.getByRole("button", { name: "Copied" }).waitFor(); await from.getByRole("button", { name: "Copied" }).waitFor({ state: "detached" }); return p.evaluate(() => navigator.clipboard.readText()); };
    const pin = [await digits(team, "Patient"), await digits(team, "Doctor")];
    assert.ok(pin.every((x) => /^\d{6}$/.test(x)) && pin[0] !== pin[1]);
    await team.locator(".hp-roomlink a", { hasText: `/direct-video-call/${r.roomId}` }).waitFor();
    await see(team, /^Expires .+ Limited to 2 participants\.$/);
    const invite = await copied(team, box(team, "Doctor"), "Copy WhatsApp message");
    assert.ok(invite.includes(`/direct-video-call/${r.roomId}`) && invite.includes(pin[1]) && !invite.includes(pin[0]));
    assert.equal(await copied(team, box(team, "Doctor"), "Copy PIN"), pin[1]);
    assert.equal(await copied(team, box(team, "Patient"), "Copy PIN"), pin[0]);
    await box(team, "Patient").getByText("Not sent yet").waitFor();
    assert.equal(await team.getByText(/regenerate|Send on WhatsApp|Send by email|Copy the invite/i).count(), 0);
    await shot(team, "video-team");

    // The PIN request fails: the link still shows, and "Try again" brings the PIN.
    const answers = [], keep = (x) => { if (x.url().includes("/api/")) answers.push(x.text().catch(() => "")); };
    partner.on("response", keep);
    await partner.route("**/pins", (x) => x.fulfill({ status: 500, body: "{}" }));
    await partner.reload();
    await see(partner, "The PINs did not load.");
    await partner.locator(".hp-roomlink a", { hasText: r.roomId }).waitFor();
    await partner.unroute("**/pins");
    await button(partner, "Try again").click();
    assert.equal(await digits(partner, "Patient"), pin[0]);
    for (let i = 0; i < 2; i += 1) { await partner.reload(); assert.equal(await digits(partner, "Patient"), pin[0]); }
    assert.equal((await api.PartnerCase.findById(id).lean()).portal.log.filter((l) => l.action === "sawPins" && l.side === "partner").length, 1);
    assert.equal(await box(partner, "Doctor").count(), 0);
    assert.ok(!(await partner.content()).includes(pin[1]) && !partner.url().includes(pin[0]));
    assert.ok(!(await partner.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).includes(pin[0]));
    const all = (await Promise.all(answers)).join(""); partner.off("response", keep);
    assert.ok(all.includes(pin[0]) && !all.includes(pin[1]));
    await shot(partner, "video-partner");
    const text = await copied(partner, box(partner, "Patient"), "Copy WhatsApp message");
    await see(partner, /Sent just now/);
    assert.ok(text.includes(r.roomId) && text.includes(`Your PIN is ${pin[0]}`) && !text.includes(pin[1]) && !/fever/i.test(text));
    let sent = "";
    await partnerContext.route("https://wa.me/**", (x) => { sent = decodeURIComponent(x.request().url()); return x.fulfill({ status: 200, contentType: "text/plain", body: "WhatsApp" }); });
    const [tab] = await Promise.all([partnerContext.waitForEvent("page"), button(partner, "Send on WhatsApp").click()]);
    await tab.getByText("WhatsApp").waitFor(); await tab.close();
    assert.ok(sent.includes(`Your PIN is ${pin[0]}`) && !sent.includes(pin[1]));
    await partner.setViewportSize({ width: 390, height: 800 });
    assert.ok(await partner.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await partner.setViewportSize({ width: 1280, height: 900 });
  });

  test("the Video links page: who is in the room, a new link, and closing the old one", async () => {
    const old = await room();
    api.live.set("s1", { roomId: old.roomId, guestId: "guest", role: "patient" });
    await team.getByRole("link", { name: "Video links" }).click();
    const card = team.locator(".hp-linkrow", { hasText: "Anna Kowalski" });
    await card.getByText("Link open").waitFor();
    await card.getByText("In the room", { exact: true }).waitFor();
    await card.getByText("Not in the room", { exact: true }).waitFor();
    assert.equal(await card.locator("strong").count(), 0); // many cases on one page: the PINs only after a click
    await card.getByRole("button", { name: "Show both PINs" }).click();
    await card.locator("strong").nth(1).waitFor();
    await shot(team, "video-links");
    await card.getByRole("button", { name: "Make a new link" }).click();
    await card.getByText("The old link stays open until you close it.").waitFor();
    await card.getByRole("button", { name: "Make a new link" }).click();
    await card.getByText("An old video link of this case is still open.").waitFor();
    assert.notEqual((await room()).roomId, old.roomId);
    await partner.reload();
    await see(partner, "The video link has changed. Please send Anna the new one.");
    await team.getByRole("link", { name: "Cases", exact: true }).click();
    await team.locator("tr", { hasText: "Anna Kowalski" }).getByRole("link", { name: "Close the old link" }).click();
    await button(team, "Close the old link").click();
    await see(team, "Anyone in this call will be disconnected.");
    assert.equal((await api.DirectVideoRoom.findOne({ roomId: old.roomId }).lean()).status, "active");
    await button(team, "Yes, close it now").click();
    await team.getByText("An old video link of this case is still open.").waitFor({ state: "detached" });
    assert.equal((await api.DirectVideoRoom.findOne({ roomId: old.roomId }).lean()).status, "closed");
  });

  test("a link that ends during the visit can stay open longer, also when the live check fails", async () => {
    await team.route("**/links/live/search", (r) => r.fulfill({ status: 500, body: "{}" }));
    const r = await room();
    await api.DirectVideoRoom.updateOne({ roomId: r.roomId }, { $set: { expiresAt: new Date(Date.now() + 6 * api.HOUR) } });
    await team.reload();
    await see(team, "This link closes before the visit is over.");
    assert.equal(await team.getByText("Not in the room").count(), 0);
    await button(team, "Keep the link open longer").click();
    await team.getByText("This link closes before the visit is over.").waitFor({ state: "detached" });
    assert.ok((await room()).expiresAt - Date.now() > 71 * api.HOUR);
  });

  test("a closed link shows no PINs, on both sides", async () => {
    const r = await room();
    await api.DirectVideoRoom.updateOne({ roomId: r.roomId }, { $set: { status: "closed" } });
    for (const p of [team, partner]) await p.goto(p === team ? `${BASE}/${id}` : `/partner-dashboard/cases/${id}`);
    await see(team, "This video link is closed.");
    await button(team, "Make a new link").waitFor();
    await see(partner, "This video link has ended.");
    for (const p of [team, partner]) assert.equal(await p.locator(".hp-pin").count(), 0);
  });

  test("a pasted link stays as it is, and no page had an error", async () => {
    const pasted = await api.make({ name: "Paul Pasted", stage: "ready" });
    await team.goto(`${BASE}/${pasted}`);
    await button(team, "Change the link").waitFor();
    await partner.goto(`/partner-dashboard/cases/${pasted}`);
    await partner.locator('a[href^="https://wa.me/"]').waitFor();
    for (const p of [team, partner]) assert.equal(await p.locator(".hp-room").count(), 0);
    assert.deepEqual(errors, []);
  });
});
