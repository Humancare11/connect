import test from "node:test";
import assert from "node:assert/strict";
import {
  rate, initials, avatarColor, statusLabel, filterCounts, reportFilters, filterPeople, campaignStatusLabel,
  holdText, estimateText, insertAtCursor, formatDateTime, formatWhen, errorMessage, isEmail, mailboxLabel,
  signatureStatus, tabSwitchPlan, MY_SIGNATURE_PATH, isRichEmpty, textToEditorHtml, normalizeLinkUrl,
} from "./marketingUtils.js";

test("rates and initials", () => {
  assert.equal(rate(88, 139), "63%");
  assert.equal(rate(1, 0), "–");
  assert.equal(initials("Shifa Kazi"), "SK");
  assert.equal(initials("Dr. Nethaji N"), "NN");
  assert.equal(initials(""), "?");
  assert.equal(avatarColor("Shifa Kazi"), avatarColor("Shifa Kazi"));
});

test("the report chips: the main ones always, the rest only when someone is in them", () => {
  const people = [{ status: "opened" }, { status: "opened" }, { status: "bounced" }, { status: "uncertain" }, { status: "delivered" }];
  const chips = reportFilters(people);
  assert.deepEqual(chips.map((c) => c.key), ["all", "replied", "clicked", "opened", "delivered", "bounced", "unsub", "uncertain"]);
  assert.equal(chips.find((c) => c.key === "opened").count, 2);
  assert.equal(chips.find((c) => c.key === "replied").count, 0);
  assert.equal(chips.find((c) => c.key === "delivered").label, "Not opened");
  assert.equal(filterCounts(people).all, 5);
  assert.equal(filterPeople(people, "all").length, 5);
  assert.deepEqual(filterPeople(people, "bounced"), [{ status: "bounced" }]);
  assert.equal(statusLabel("unsub"), "Unsubscribed");
  assert.equal(statusLabel("something-new"), "something-new");
});

test("the Opened / Clicked / Replied chips list everyone who did that, not only by final status", () => {
  const did = (o, c, r) => ({ opened: o, clicked: c, replied: r });
  const people = [
    { id: "a", status: "replied", did: did(true, true, true) }, // opened, clicked, then replied
    { id: "b", status: "clicked", did: did(true, true, false) },
    { id: "c", status: "opened", did: did(true, false, false) },
    { id: "d", status: "delivered", did: did(false, false, false) },
    { id: "e", status: "bounced", did: did(false, false, false) },
    { id: "f", status: "unsub", did: did(true, true, false) }, // clicked, then unsubscribed
  ];
  const ids = (key) => filterPeople(people, key).map((p) => p.id);
  assert.deepEqual(ids("replied"), ["a"]);
  assert.deepEqual(ids("clicked"), ["a", "b", "f"]);
  assert.deepEqual(ids("opened"), ["a", "b", "c", "f"]);
  // the other chips stay by final status
  assert.deepEqual(ids("delivered"), ["d"]);
  assert.deepEqual(ids("bounced"), ["e"]);
  assert.deepEqual(ids("unsub"), ["f"]);
  assert.equal(ids("all").length, 6);
  const counts = filterCounts(people);
  assert.equal(counts.replied, 1);
  assert.equal(counts.clicked, 3);
  assert.equal(counts.opened, 4);
  assert.equal(counts.delivered, 1);
  assert.equal(counts.unsub, 1);
  assert.equal(reportFilters(people).find((c) => c.key === "clicked").count, 3);
  // older data without "did" falls back to the final status
  assert.deepEqual(filterPeople([{ status: "clicked" }, { status: "opened" }], "clicked"), [{ status: "clicked" }]);
});

test("campaign status, hold reasons and the time estimate", () => {
  assert.equal(campaignStatusLabel("draft"), "Draft");
  assert.equal(campaignStatusLabel("stopped"), "Stopped");
  assert.match(holdText("daily_cap"), /tomorrow/);
  assert.match(holdText("ses_unavailable"), /try again/);
  assert.equal(holdText(""), "");
  assert.equal(estimateText({ minutes: 3, days: 1, dailyCap: 500 }), "About 3 min (sent steadily, not all at once)");
  assert.equal(estimateText({ minutes: 90, days: 4, dailyCap: 500 }), "About 4 days (up to 500 emails per day)");
  assert.equal(estimateText(null), "");
});

test("inserting a placeholder at the cursor or over a selection", () => {
  assert.deepEqual(insertAtCursor("Hello ,", 6, 6, "{{name}}"), { value: "Hello {{name}},", cursor: 14 });
  assert.deepEqual(insertAtCursor("Hello X", 6, 7, "{{name}}"), { value: "Hello {{name}}", cursor: 14 });
  assert.deepEqual(insertAtCursor("abc", undefined, undefined, "!"), { value: "abc!", cursor: 4 });
});

test("dates and messages", () => {
  const now = new Date("2026-11-19T12:00:00Z").getTime();
  assert.equal(formatWhen(null), "—");
  assert.equal(formatWhen("2026-11-19T11:59:40Z", now), "just now");
  assert.equal(formatWhen("2026-11-19T11:52:00Z", now), "8 min ago");
  assert.equal(formatWhen("2026-11-19T09:00:00Z", now), "3 hr ago");
  assert.match(formatWhen("2026-11-10T09:00:00Z", now), /^\d{1,2} Nov 2026, \d{1,2}:\d{2} (am|pm)$/);
  assert.equal(formatDateTime("not a date"), "");
  assert.equal(errorMessage({ response: { data: { msg: "Nope." } } }), "Nope.");
  assert.equal(errorMessage({}), "Something went wrong. Please try again.");
  assert.equal(isEmail("a@b.co"), true);
  assert.equal(isEmail("a b@c.co"), false);
  assert.equal(mailboxLabel({ displayName: "Updates", address: "u@h.co" }), "Updates — u@h.co");
});

test("signature status: off, added, or none when ticked but the sender has no signature", () => {
  assert.equal(signatureStatus({ add: false, hasImage: true }), "off");
  assert.equal(signatureStatus({ add: true, hasImage: true }), "added");
  assert.equal(signatureStatus({ add: true, hasImage: false }), "none");
  assert.equal(MY_SIGNATURE_PATH, "/admin-dashboard/email/settings/my-signature");
});

test("switching content tabs: warns before replacing HTML with text, offers convert-or-empty for typed text", () => {
  assert.equal(tabSwitchPlan({ from: "paste", to: "text", html: "<p>x</p>" }), "replace");
  assert.equal(tabSwitchPlan({ from: "file", to: "text", html: "<p>x</p>" }), "replace");
  assert.equal(tabSwitchPlan({ from: "paste", to: "text", html: "  " }), "none");
  assert.equal(tabSwitchPlan({ from: "text", to: "paste", sourceText: "Hello" }), "choose");
  assert.equal(tabSwitchPlan({ from: "text", to: "file", sourceText: "Hello" }), "choose");
  assert.equal(tabSwitchPlan({ from: "text", to: "paste", sourceText: " " }), "none");
  assert.equal(tabSwitchPlan({ from: "paste", to: "file", html: "<p>x</p>" }), "none");
  assert.equal(tabSwitchPlan({ from: "text", to: "text", sourceText: "x", html: "y" }), "none");
});

test("switching to or from the Write email editor", () => {
  assert.equal(tabSwitchPlan({ from: "paste", to: "rich", html: "<p>x</p>" }), "replace");
  assert.equal(tabSwitchPlan({ from: "file", to: "rich", html: "<p>x</p>" }), "replace");
  assert.equal(tabSwitchPlan({ from: "paste", to: "rich", html: " " }), "none");
  assert.equal(tabSwitchPlan({ from: "rich", to: "paste", sourceHtml: "<p>Hello</p>" }), "choose");
  assert.equal(tabSwitchPlan({ from: "rich", to: "file", sourceHtml: "<p>Hello</p>" }), "choose");
  assert.equal(tabSwitchPlan({ from: "rich", to: "paste", sourceHtml: "<p></p>" }), "none");
  assert.equal(tabSwitchPlan({ from: "rich", to: "rich", sourceHtml: "<p>Hello</p>", html: "x" }), "none");
  // html left over from an earlier tab does not warn when leaving the editor for a design tab
  assert.equal(tabSwitchPlan({ from: "rich", to: "paste", sourceHtml: "", html: "<p>x</p>" }), "none");
});

test("an editor with no text counts as empty (same rule as the server)", () => {
  for (const v of ["", "<p></p>", "<p><br></p>", "<p>&nbsp;</p>", " ", "<ul><li><p></p></li></ul>", null]) assert.equal(isRichEmpty(v), true, String(v));
  for (const v of ["<p>a</p>", "x", "<h2>.</h2>"]) assert.equal(isRichEmpty(v), false, v);
});

test("an old plain-text draft opens in the editor: paragraphs, line breaks, links, nothing typed is treated as code", () => {
  assert.equal(textToEditorHtml("Hello {{name}},\nline two\n\nSee https://example.com/a?b=1&c=2."), '<p>Hello {{name}},<br>line two</p><p>See <a href="https://example.com/a?b=1&amp;c=2">https://example.com/a?b=1&amp;c=2</a>.</p>');
  assert.equal(textToEditorHtml("<script>alert(1)</script>"), "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
  assert.equal(textToEditorHtml("  \n "), "");
});

test("link box: https and mailto only, {{placeholders}} kept, anything else refused", () => {
  assert.equal(normalizeLinkUrl("https://a.example/x?n={{name}}"), "https://a.example/x?n={{name}}");
  assert.equal(normalizeLinkUrl("example.com/page"), "https://example.com/page");
  assert.equal(normalizeLinkUrl("me@example.com"), "mailto:me@example.com");
  assert.equal(normalizeLinkUrl("mailto:me@example.com"), "mailto:me@example.com");
  assert.equal(normalizeLinkUrl("{{company}}.example.com"), "https://{{company}}.example.com");
  for (const bad of ["", "  ", "javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "tel:123", "//evil.example", "two words", "https:", "nodots", "{{name}}"]) assert.equal(normalizeLinkUrl(bad), "", bad);
});
