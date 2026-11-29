// The real server, probed from loopback and from this machine's own network address.
const test = require("node:test");
const assert = require("node:assert/strict");
const net = require("node:net");
const os = require("node:os");
const { startStack } = require("../helpers/signalingStack");

const lanAddress = Object.values(os.networkInterfaces())
  .flat()
  .find((i) => i && i.family === "IPv4" && !i.internal && !i.address.startsWith("169.254."))?.address;

const canConnect = (host, port) =>
  new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(2000, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });

for (const [name, env, reachableFromNetwork] of [
  ["by default only loopback reaches the server", { BIND_HOST: "" }, false],
  ["BIND_HOST=0.0.0.0 listens on every interface", { BIND_HOST: "0.0.0.0" }, true],
]) {
  test(name, { skip: !lanAddress && "no network interface to probe from" }, async () => {
    const stack = await startStack({ env });
    try {
      const port = Number(new URL(stack.baseUrl).port);
      assert.equal(await canConnect("127.0.0.1", port), true, "loopback");
      assert.equal(await canConnect(lanAddress, port), reachableFromNetwork, "network address");
    } finally {
      await stack.stop();
    }
  });
}
