const { test } = require("node:test");
const assert = require("node:assert/strict");
const { plan, MAX_USERS } = require("../scripts/migrateWhiteLabelPartnerLogins");

const acct = (email, over = {}) => ({ name: "Pat", email, partner: "p1", partnerName: "Acko", password: "SHOULD-NEVER-APPEAR", ...over });

test("one invited user per old account; email lower-cased; no password carried", () => {
  const rows = plan([acct("Pat@Acko.Example")], [], {});
  assert.equal(rows[0].action, "create");
  assert.equal(rows[0].email, "pat@acko.example");
  assert.equal(JSON.stringify(rows).includes("SHOULD-NEVER-APPEAR"), false);
  assert.equal("password" in rows[0], false);
});

test("skips: bad email, email already in use, duplicates in the same run, company full", () => {
  const rows = plan([acct("nope"), acct("used@x.co"), acct("new@x.co"), acct("NEW@x.co")], ["used@x.co"], {});
  assert.deepEqual(rows.map((r) => r.action), ["skip", "skip", "create", "skip"]);
  const full = plan([acct("a@x.co")], [], { p1: MAX_USERS });
  assert.match(full[0].reason, /already has 10/);
});
