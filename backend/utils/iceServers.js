// The one ICE server list, for appointment calls (routes/rtc.js) and guest calls
// (controllers/directVideoRoomController.js). Both providers are offered at
// once: STUN, Cloudflare TURN when enabled, then each of our coturn regions.
// The response shape is what installed apps already read.
const { buildStunServers, TURN_REGIONS } = require("./iceServerRegions");
const { generateTurnCredentials } = require("./turnCredentials");
const { createCloudflareTurn } = require("./cloudflareTurn");

const cloudflare = createCloudflareTurn();

async function buildIceResponse({
  identifier,
  cacheKey = identifier,
  logTag = "rtc",
  provider = cloudflare,
  regions = TURN_REGIONS,
} = {}) {
  const iceServers = buildStunServers();
  let ttlSeconds = null;
  // The soonest expiry, so a client scheduling a refresh is never late.
  const addRelay = ({ urls, username, credential }, ttl) => {
    iceServers.push({ urls, username, credential, credentialType: "password" });
    ttlSeconds = ttlSeconds === null ? ttl : Math.min(ttlSeconds, ttl);
  };

  const external = await provider.getServer(cacheKey);
  if (external) addRelay(external, external.ttlSeconds);

  for (const region of regions) {
    if (!region.secret) {
      console.warn(`[${logTag}] A TURN region has urls configured but no matching secret - skipping it.`);
      continue;
    }
    const creds = generateTurnCredentials({ identifier, secret: region.secret });
    if (creds) addRelay({ urls: region.urls, ...creds }, creds.ttlSeconds);
  }

  // No relay at all: calls across strict NATs / mobile carriers will fail. The
  // client is told so it can say so instead of spinning on "Connecting...".
  const turnAdded = ttlSeconds !== null;
  if (!turnAdded) console.warn(`[${logTag}] No usable TURN server - serving STUN-only ICE config.`);

  return { iceServers, ttlSeconds: ttlSeconds || 0, ...(turnAdded ? {} : { warning: "no_turn" }) };
}

module.exports = { buildIceResponse };
