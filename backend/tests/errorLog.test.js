// The global error handler's log line never carries a request body (a booking's address and ZIP).
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const express = require("express");
const { errorLogLine } = require("../utils/errorLog");

const ADDRESS = "PATIENT-HOME-7 Baner Road";
const ZIP = "411045";

describe("the error log", () => {
  test("a malformed booking body puts neither the address nor the ZIP in the log", async () => {
    const lines = [];
    const app = express();
    app.use(express.json());
    app.post("/api/white-label/appointments", (req, res) => res.json({}));
    app.use((err, req, res, next) => { // the same call server.js makes
      lines.push(errorLogLine(err, req, err.status));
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
    for (const line of lines) assert.equal(line, "[error] SyntaxError status=400 path=/api/white-label/appointments");
  });

  test("server.js logs only that line from its global error handler", () => {
    const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
    const handler = source.slice(source.indexOf("// ── Global error handler"), source.indexOf("const PORT = process.env.PORT"));
    assert.deepEqual(handler.match(/console\.\w+\(.*\)/g), ["console.error(errorLogLine(err, req, status))"]);
  });
});
