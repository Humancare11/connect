// Browser tests of the chat on the case page: the REAL site and backend routes over a throwaway in-memory MongoDB.
// Run: node --test tests/e2e/partnerPortal/chat.e2e.test.mjs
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

describe("the chat of a case in a real browser", { skip: skip || false }, () => {
  let api, site, browser, page, team;
  const errors = [], one = (id) => `/partner-dashboard/cases/${id}`;
  const chat = (p = page) => p.getByRole("button", { name: /^Open the chat/ }), panel = (p = page) => p.getByRole("dialog");
  const saved = async (id) => (await api.PartnerCase.findById(id).lean()).messages.filter((m) => m.authorRole !== "system").map((m) => m.body);
  const opened = async (p, path) => { await p.goto(path); await chat(p).waitFor(); };

  before(async () => {
    api = await startApiServer();
    process.env.PARTNER_PORTAL_V2 = "true";
    [site, browser] = await Promise.all([startSite(createServer, api.url), chromium.launch({ executablePath: findBrowser(), args: BROWSER_ARGS })]);
    page = await (await signIn(browser, site.url, "meera@x.example")).newPage();
    team = await (await signIn(browser, site.url, "admin@x.example")).newPage();
    for (const p of [page, team]) { p.on("pageerror", (e) => errors.push(e.message)); p.setDefaultTimeout(60000); await p.clock.install(); }
    const id = await api.make({ name: "Warm Up" });
    await Promise.all([opened(page, one(id)), opened(team, `/admin-dashboard/partner-cases/${id}`)]);
    for (const p of [page, team]) p.setDefaultTimeout(15000);
  }, { timeout: 120000 });
  after(async () => { await browser?.close(); await site?.close(); await api?.close(); });

  test("a message comes in: the number shows, and a half-filled form stays as it is", async () => {
    const id = await api.make({ name: "Hanna Half", stage: "offer" });
    await opened(page, one(id));
    await page.getByRole("button", { name: "Change", exact: true }).click();
    await page.getByLabel("Policy number").fill("P-77");
    await page.getByRole("button", { name: "Ask for a change" }).click();
    await page.getByLabel("What should we change?").fill("Later, ple");
    await api.act("team", id, "message", { text: "Is 5 pm fine?", ask: true });
    await page.clock.fastForward(31000);
    await page.getByRole("button", { name: "Open the chat, 1 new message" }).waitFor();
    await page.getByRole("heading", { name: "Humancare asked you a question" }).waitFor();
    assert.deepEqual([await page.getByLabel("Policy number").inputValue(), await page.getByLabel("What should we change?").inputValue()], ["P-77", "Later, ple"]);
    // The button in the box opens it. With the panel open the next one comes faster, and what is typed there stays too.
    await page.getByRole("button", { name: "Open the chat", exact: true }).first().click();
    await panel().getByText("Is 5 pm fine?").waitFor();
    await panel().getByLabel("Write a message").fill("Yes, 5");
    await api.act("team", id, "message", { text: "Or 6 pm?" });
    await page.clock.fastForward(11000);
    await panel().getByText("Or 6 pm?").waitFor();
    assert.equal(await panel().getByLabel("Write a message").inputValue(), "Yes, 5");
    // Closed with Escape: the focus is on the button, the text is kept, and nothing is new, also after a page load.
    await page.keyboard.press("Escape");
    await panel().waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.className === "hp-chatbutton");
    await page.keyboard.press("Enter");
    assert.equal(await panel().getByLabel("Write a message").inputValue(), "Yes, 5");
    await panel().getByRole("button", { name: "Close the chat" }).click();
    await page.reload();
    await page.getByRole("button", { name: "Open the chat", exact: true }).first().waitFor();
    const kept = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith("hp-seen-")));
    assert.ok(kept.length === 1 && kept[0][1] === "2" && kept[0][0].includes(id), JSON.stringify(kept));
  });

  test("Enter sends once, Shift and Enter make a new line, and a failed message keeps its text", async () => {
    const id = await api.make({ name: "Egon Enter" });
    await opened(page, one(id));
    await chat().click();
    const box = panel().getByLabel("Write a message");
    await box.fill("Line one");
    await page.keyboard.press("Shift+Enter"); await page.keyboard.type("line two");
    await page.route("**/act", (r) => r.abort());
    await page.keyboard.press("Enter");
    await panel().getByText("The message was not sent. Your text is still here.").waitFor();
    assert.equal(await box.inputValue(), "Line one\nline two");
    await page.unroute("**/act");
    await page.route("**/act", async (r) => { await new Promise((ok) => setTimeout(ok, 300)); await r.continue(); });
    await page.keyboard.press("Enter"); await page.keyboard.press("Enter"); await panel().getByRole("button", { name: "Send message" }).click();
    await panel().locator("li.is-me", { hasText: "line two" }).waitFor();
    await page.unroute("**/act");
    assert.equal(await box.inputValue(), "");
    assert.deepEqual(await saved(id), ["Line one\nline two"]);
    // Our team sees it as new, on its own page.
    await opened(team, `/admin-dashboard/partner-cases/${id}`);
    await team.getByRole("button", { name: "Open the chat, 1 new message" }).click();
    await panel(team).getByText("line two").waitFor();
  });

  test("the button covers nothing at the end of the page, also next to the site's own live chat, and fills a phone", async () => {
    const id = await api.make({ name: "Cora Corner" });
    const free = () => page.evaluate(() => { scrollTo(0, document.body.scrollHeight); const b = document.querySelector(".hp-chatbutton").getBoundingClientRect(), w = document.querySelector("#chat-widget-container")?.getBoundingClientRect(); return { end: [...document.querySelectorAll(".hp-main > *")].at(-1).getBoundingClientRect().bottom <= b.top, widget: !w || b.bottom <= w.top }; });
    try {
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 800 });
        await opened(page, one(id));
        await page.evaluate(() => document.querySelector("#chat-widget-container")?.remove());
        assert.deepEqual(await free(), { end: true, widget: true }, `${width}`);
        await page.evaluate(() => { const d = document.createElement("div"); d.id = "chat-widget-container"; d.style.cssText = "position:fixed;right:0;bottom:0;width:84px;height:84px"; document.body.append(d); });
        assert.deepEqual(await free(), { end: true, widget: true }, `${width} with the live chat`);
      }
      await chat().click();
      const size = await panel().boundingBox();
      assert.deepEqual([size.x, size.y, size.width, size.height], [0, 0, 390, 800]);
      const send = await panel().getByRole("button", { name: "Send message" }).boundingBox();
      assert.ok(send.y + send.height <= 716); // above the live chat
      for (let i = 0; i < 4; i += 1) { await page.keyboard.press("Tab"); assert.ok(await page.evaluate(() => document.querySelector(".hp-chat").contains(document.activeElement))); }
    } finally { await page.setViewportSize({ width: 1280, height: 900 }); }
  });

  test("no page threw an error", () => assert.deepEqual(errors, []));
});
