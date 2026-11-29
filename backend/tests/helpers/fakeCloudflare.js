// Preloaded into the test backend (NODE_OPTIONS=--require): answers requests to
// Cloudflare's TURN API locally, so no test ever reaches it. FAKE_CLOUDFLARE
// picks the behaviour: "ok" or "fail".
const realFetch = global.fetch;

global.fetch = async (input, options) => {
  if (!String(input).startsWith("https://rtc.live.cloudflare.com/")) return realFetch(input, options);
  if (process.env.FAKE_CLOUDFLARE !== "ok") return new Response("{}", { status: 500 });
  return new Response(
    JSON.stringify({
      iceServers: [
        {
          urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp"],
          username: "fake-user",
          credential: "fake-pass",
        },
      ],
    }),
    { status: 201, headers: { "Content-Type": "application/json" } },
  );
};
