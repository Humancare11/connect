// The global error handler's log never carries a request body (a booking's address and ZIP), and still has the stack
// trace of a normal server error.
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const express = require("express");
const { errorLogArgs } = require("../utils/errorLog");

const ADDRESS = "PATIENT-HOME-7 Baner Road";
const ZIP = "411045";

describe("the error log", () => {
  test("a malformed booking body puts neither the address nor the ZIP in the log", async () => {
    const lines = [];
    const app = express();
    app.use(express.json());
    app.post("/api/white-label/appointments", (req, res) => res.json({}));
    app.use((err, req, res, next) => { // the same call server.js makes
      lines.push(errorLogArgs(err, req, err.status));
      res.status(err.status).json({});
    });
    const s = http.createServer(app);
    await new Promise((r) => s.listen(0, "127.0.0.1", r));
    try {
      for (const bad of [`{"address":"${ADDRESS}","zip":"${ZIP}",}`, `{"zip":${ZIP}x}`, `"${ADDRESS} ${ZIP}`]) {
        const res = await fetch(`http://127.0.0.1:${s.address().port}/api/white-label/appointments?zip=${ZIP}`, {
          method: "POST", headers: { "content-type": "application/json" }, body: bad,
        });
        assert.equal(res.status, 400);
      }
    } finally {
      await new Promise((r) => s.close(r));
    }
    assert.equal(lines.length, 3);
    for (const args of lines) assert.deepEqual(args, ["[error] SyntaxError status=400 path=/api/white-label/appointments"]);
  });

  test("a normal thrown error still logs its stack", async () => {
    const logged = [];
    const app = express();
    app.get("/api/boom", () => { throw new TypeError("boom happened"); });
    app.use((err, req, res, next) => {
      logged.push(errorLogArgs(err, req, 500));
      res.status(500).json({});
    });
    const s = http.createServer(app);
    await new Promise((r) => s.listen(0, "127.0.0.1", r));
    try {
      assert.equal((await fetch(`http://127.0.0.1:${s.address().port}/api/boom?zip=${ZIP}`)).status, 500);
    } finally {
      await new Promise((r) => s.close(r));
    }
    const [line, stack] = logged[0];
    assert.equal(line, "[error] TypeError status=500 path=/api/boom");
    assert.match(stack, /^TypeError: boom happened\n\s+at /);
  });

  test("a SyntaxError of our own code is not mistaken for a body error", () => {
    const [, stack] = errorLogArgs(new SyntaxError("bad stored value"), { originalUrl: "/api/x" }, 500);
    assert.match(stack, /bad stored value/);
  });

  test("server.js logs only that line from its global error handler", () => {
    const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
    const handler = source.slice(source.indexOf("// ── Global error handler"), source.indexOf("const PORT = process.env.PORT"));
    assert.deepEqual(handler.match(/console\.\w+\(.*\)/g), ["console.error(...errorLogArgs(err, req, status))"]);
  });
});
