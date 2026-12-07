// A TCP proxy between a test client and the real server, to drop a connection the
// two ways a network does:
//   cleanDrop()    both ends see the connection close
//   halfOpenDrop() only the client sees it close; the server keeps the old
//                  connection until its own ping timeout (a phone that changed network)
const net = require("node:net");

async function halfOpenProxy(targetPort) {
  const pairs = [];
  const server = net.createServer((client) => {
    const upstream = net.connect(targetPort, "127.0.0.1");
    const pair = { client, upstream, halfOpen: false };
    pairs.push(pair);
    client.on("data", (d) => !pair.halfOpen && upstream.write(d));
    upstream.on("data", (d) => !pair.halfOpen && client.write(d));
    client.on("error", () => {});
    upstream.on("error", () => {});
    client.on("close", () => !pair.halfOpen && upstream.destroy());
    upstream.on("close", () => !pair.halfOpen && client.destroy());
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  const latest = () => pairs[pairs.length - 1];
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    cleanDrop() {
      const { client, upstream } = latest();
      client.destroy();
      upstream.destroy();
    },
    halfOpenDrop() {
      const pair = latest();
      pair.halfOpen = true;
      pair.client.destroy();
    },
    close() {
      for (const { client, upstream } of pairs) {
        client.destroy();
        upstream.destroy();
      }
      server.close();
    },
  };
}

module.exports = { halfOpenProxy };
