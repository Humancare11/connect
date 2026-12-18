const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const EventEmitter = require("node:events");
const { Server } = require("socket.io");
const { createGracefulShutdown, registerShutdownSignals, isServerShutdownDisconnect } = require("../utils/gracefulShutdown");

const quietLogger = () => {
  const lines = { log: [], error: [] };
  return { lines, log: (...a) => lines.log.push(a.join(" ")), error: (...a) => lines.error.push(a.join(" ")) };
};

test("real http + socket.io server: closes once, no ERR_SERVER_NOT_RUNNING, exit 0", async () => {
  const server = http.createServer();
  const io = new Server(server);
  await new Promise((resolve) => server.listen(0, resolve));

  const logger = quietLogger();
  const exits = [];
  let dbCloses = 0;
  const shutdown = createGracefulShutdown({
    io,
    server,
    closeDatabase: async () => { dbCloses += 1; },
    exit: (code) => exits.push(code),
    logger,
  });

  await shutdown("SIGTERM");
  assert.deepEqual(exits, [0]);
  assert.equal(dbCloses, 1);
  assert.equal(server.listening, false);
  assert.deepEqual(logger.lines.error, []);
});

test("io.close() disconnects sockets with the reason the server treats as shutdown", async () => {
  // Guards the Socket.IO reason string isServerShutdownDisconnect relies on.
  const server = http.createServer();
  const io = new Server(server);
  await new Promise((resolve) => server.listen(0, resolve));
  const { io: ioClient } = require("socket.io-client");
  const reason = new Promise((resolve) => io.on("connection", (socket) => socket.on("disconnect", resolve)));
  const client = ioClient(`http://127.0.0.1:${server.address().port}`, { transports: ["websocket"], reconnection: false });
  await new Promise((resolve) => client.on("connect", resolve));
  await io.close();
  assert.equal(isServerShutdownDisconnect(await reason), true);
  assert.equal(isServerShutdownDisconnect("transport close"), false);
  client.close();
});

test("a second signal does not run shutdown again", async () => {
  const server = http.createServer();
  const io = new Server(server);
  await new Promise((resolve) => server.listen(0, resolve));

  const exits = [];
  let dbCloses = 0;
  const shutdown = createGracefulShutdown({
    io,
    server,
    closeDatabase: async () => { dbCloses += 1; },
    exit: (code) => exits.push(code),
    logger: quietLogger(),
  });

  await Promise.all([shutdown("SIGINT"), shutdown("SIGTERM"), shutdown("SIGINT")]);
  assert.deepEqual(exits, [0]);
  assert.equal(dbCloses, 1);
});

test("a genuine close error still exits 1", async () => {
  const exits = [];
  const logger = quietLogger();
  const shutdown = createGracefulShutdown({
    io: { close: (cb) => cb(new Error("boom")) },
    server: { listening: false },
    closeDatabase: async () => {},
    exit: (code) => exits.push(code),
    logger,
  });
  await shutdown("SIGTERM");
  assert.deepEqual(exits, [1]);
  assert.equal(logger.lines.error.length, 1);
});

test("signal handlers are registered only once per process", () => {
  const proc = new EventEmitter();
  const calls = [];
  assert.equal(registerShutdownSignals(proc, (s) => calls.push(s)), true);
  assert.equal(registerShutdownSignals(proc, (s) => calls.push(s)), false);
  proc.emit("SIGTERM");
  proc.emit("SIGINT");
  assert.deepEqual(calls, ["SIGTERM", "SIGINT"]);
  assert.equal(proc.listenerCount("SIGTERM"), 1);
  assert.equal(proc.listenerCount("SIGINT"), 1);
});

test("an open keep-alive connection and a stuck request do not run the shutdown into its timeout", async () => {
  const server = http.createServer((req, res) => {
    if (req.url === "/stuck") return; // never answered
    res.end("ok");
  });
  const io = new Server(server);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;

  // A keep-alive connection that stays open after its response, and a request that never ends.
  const agent = new http.Agent({ keepAlive: true });
  await new Promise((resolve) => http.get({ port, path: "/", agent }, (res) => res.resume().on("end", resolve)));
  const stuck = http.get({ port, path: "/stuck", agent: false });
  stuck.on("error", () => {});
  await new Promise((resolve) => setTimeout(resolve, 100));

  const exits = [];
  const logger = quietLogger();
  const started = Date.now();
  const shutdown = createGracefulShutdown({
    io,
    server,
    closeDatabase: async () => {},
    exit: (code) => exits.push(code),
    logger,
    timeoutMs: 6000,
    connectionDrainMs: 300,
  });
  await shutdown("SIGTERM");
  agent.destroy();
  assert.deepEqual(exits, [0], logger.lines.error.join(" | "));
  assert.ok(Date.now() - started < 3000, "closed well inside the timeout");
  assert.deepEqual(logger.lines.error, []);
});

test("a shutdown that does time out says what it was waiting for", async () => {
  const exits = [];
  const logger = quietLogger();
  const shutdown = createGracefulShutdown({
    io: { close: () => {} }, // never calls back
    server: { listening: false },
    closeDatabase: async () => {},
    exit: (code) => exits.push(code),
    logger,
    timeoutMs: 50,
    connectionDrainMs: 10_000,
  });
  shutdown("SIGTERM");
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.deepEqual(exits, [1]);
  assert.match(logger.lines.error[0], /timed out while closing Socket\.IO and the HTTP server/);
});

test("the restart is announced before anything closes, and only when an announcement is given", async () => {
  const run = async (announce) => {
    const order = [];
    const shutdown = createGracefulShutdown({
      io: { close: (done) => { order.push("close"); done(); } },
      server: { listening: false },
      closeDatabase: async () => {},
      exit: () => {},
      logger: quietLogger(),
      announce: announce && (() => order.push("announce")),
      announceDelayMs: 5,
    });
    await shutdown("SIGTERM");
    return order;
  };
  assert.deepEqual(await run(true), ["announce", "close"]);
  assert.deepEqual(await run(false), ["close"]);
});

test("a failing announcement does not stop the shutdown", async () => {
  const exits = [];
  const shutdown = createGracefulShutdown({
    io: { close: (done) => done() },
    server: { listening: false },
    closeDatabase: async () => {},
    exit: (code) => exits.push(code),
    logger: { log: () => {}, error: () => {}, warn: () => {} },
    announce: () => { throw new Error("boom"); },
    announceDelayMs: 1,
  });
  await shutdown("SIGTERM");
  assert.deepEqual(exits, [0]);
});
