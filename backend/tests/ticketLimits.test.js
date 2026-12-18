// New support tickets: length limits and at most five an hour per doctor or patient.
const { test, describe, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createDoctorApp } = require("./helpers/doctorApp");
const Ticket = require("../models/Ticket");
const UserTicket = require("../models/UserTicket");

describe("support ticket limits", () => {
  const app = createDoctorApp();
  before(async () => { await app.start(); await app.user("admin"); });
  after(app.stop);

  const KINDS = {
    doctor: { path: "/api/tickets/create", Model: Ticket, reply: (id) => `/api/tickets/${id}/reply`, account: () => app.doctor() },
    patient: { path: "/api/tickets/user/create", Model: UserTicket, reply: (id) => `/api/tickets/user/${id}/reply`, account: () => app.user("user") },
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

  for (const [who, { path, Model, reply, account }] of Object.entries(KINDS)) {
    const create = (person, body) => app.call("POST", path, { token: person.token, body: { title: "Help", description: "Please help", ...body } });

    test(`${who}: text that is missing, not text, too long or in an unknown category is refused`, async () => {
      const person = await account();
      const cases = [
        [{ title: "" }, "Title and description are required."],
        [{ description: "   " }, "Title and description are required."],
        [{ title: { $ne: 1 } }, "Title and description are required."],
        [{ title: "x".repeat(151) }, "Title can be up to 150 characters."],
        [{ description: "x".repeat(2001) }, "Description can be up to 2000 characters."],
        [{ category: "nonsense" }, "Please choose a category from the list."],
        [{ category: { $ne: 1 } }, "Please choose a category from the list."],
      ];
      for (const [body, message] of cases) {
        const res = await create(person, body);
        assert.equal(res.status, 400);
        assert.equal(res.body.message, message);
      }
      // None of those used up the allowance, and the exact limits are fine.
      for (let i = 0; i < 5; i += 1) {
        assert.equal((await create(person, { title: "x".repeat(150), description: "y".repeat(2000) })).status, 201);
      }
      assert.equal(await Model.countDocuments({ createdBy: person.id }), 5);
    });

    test(`${who}: the sixth ticket in an hour is refused and sends no email; replies and other people are not affected`, async () => {
      const person = await account();
      const title = `Limit ${who}`;
      const emails = () => app.mails.filter((mail) => mail.subject.includes(title)).length;
      let last;
      for (let i = 0; i < 5; i += 1) last = await create(person, { title });
      assert.equal(last.status, 201);
      for (let i = 0; i < 100 && emails() < 5; i += 1) await settle();
      assert.equal(emails(), 5);
      const sixth = await create(person, { title });
      assert.equal(sixth.status, 429);
      assert.match(sixth.body.message, /^You have raised too many tickets\. Please wait \d+ minutes, or reply to an existing ticket\.$/);
      await settle();
      assert.equal(emails(), 5);
      assert.equal((await app.call("POST", reply(last.body.ticket._id), { token: person.token, body: { text: "More" } })).status, 201);
      assert.equal((await create(await account(), {})).status, 201);
    });
  }
});
