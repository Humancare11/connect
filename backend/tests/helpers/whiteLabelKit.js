// Shared setup for the white label tests: an in-memory MongoDB, the real routers over HTTP, a partner with a real RSA
// key pair, and a signer that makes partner tokens the way a partner's server would.
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

const http = require("node:http");
const crypto = require("node:crypto");
const express = require("express");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer, MongoMemoryReplSet } = require("mongodb-memory-server");

const Partner = require("../../models/Partner");
const User = require("../../models/User");
const Session = require("../../models/Session");
const { signAccessToken } = require("../../middleware/verifyToken");
const { parsePublicKey } = require("../../services/whiteLabel/keyService");

const AUDIENCE = "humancare-white-label";

function newKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = publicKey.export({ type: "spki", format: "pem" }).toString();
  return { privateKey, publicPem: pem, kid: parsePublicKey(pem).kid };
}

// replSet: true starts a one-node replica set, for routes that use a transaction (the white label booking).
async function start({ mount, replSet = false } = {}) {
  const mongod = replSet ? await MongoMemoryReplSet.create({ replSet: { count: 1 } }) : await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all([User.init(), Partner.init(), require("../../models/WhiteLabelTokenUse").init(), require("../../models/WhiteLabelSession").init()]);
  const app = express();
  app.set("trust proxy", true); // each test call can present its own client address, so the per-address limits do not interfere
  app.use(express.json());
  app.use(cookieParser());
  // Same order as server.js: the white label session guard first, then the routers.
  app.use("/api", require("../../middleware/blockWhiteLabelSessions").blockWhiteLabelSessions);
  if (mount) mount(app);
  app.use("/api/white-label", require("../../routes/whiteLabel"));
  app.use("/api/superadmin/white-label", require("../../routes/superadminWhiteLabel"));
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      await mongoose.disconnect();
      await mongod.stop();
    },
  };
}

// A raw call that also returns the headers (the tests check that no cookie is ever set).
let callNo = 0;
async function call(base, method, path, { body, token, ip } = {}) {
  callNo += 1;
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip || `10.${(callNo >> 16) & 255}.${(callNo >> 8) & 255}.${callNo & 255}`,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  return { status: res.status, body: json, headers: res.headers };
}

let counter = 0;
async function makePartner({ status = "test", enabled = true, withKey = true, whiteLabel = {}, slug, kind = "white-label" } = {}) {
  counter += 1;
  const key = newKeyPair();
  const creator = await User.create({ name: "Admin", email: `creator${counter}-${Date.now()}@example.com`, password: "x", role: "superadmin" });
  const partner = await Partner.create({
    partnerCode: `PTR-T${counter}${Date.now()}`,
    companyName: `Test Partner ${counter}`,
    slug: slug || `test-partner-${counter}-${Date.now()}`,
    createdBy: creator._id,
    ...(kind ? { kind } : {}),
    whiteLabel: {
      enabled,
      status,
      keys: withKey ? [{ kid: key.kid, publicKey: key.publicPem.trim(), active: true }] : [],
      ...whiteLabel,
    },
  });
  return { partner, key };
}

// Signs a token as the partner would. `over` replaces claims, `opts` the signing details.
function signPartnerToken(partner, key, over = {}, opts = {}) {
  const now = opts.now || Math.floor(Date.now() / 1000);
  const claims = {
    sub: "cust-1001",
    name: "Asha Verma",
    email: "asha@example.com",
    phone: "+919800000000",
    dob: "1990-04-12",
    gender: "female",
    country: "India",
    city: "Mumbai",
    policy: { number: "POL-12345", status: "active", validTo: "2099-12-31" },
    iat: now,
    exp: now + 120,
    jti: crypto.randomUUID(),
    ...over,
  };
  return jwt.sign(claims, opts.privateKey || key.privateKey, {
    algorithm: opts.algorithm || "RS256",
    keyid: opts.kid === undefined ? key.kid : opts.kid,
    issuer: opts.issuer === undefined ? partner.slug : opts.issuer,
    audience: opts.audience === undefined ? AUDIENCE : opts.audience,
   
  });
}

async function makeAdminToken(role = "superadmin") {
  counter += 1;
  const user = await User.create({ name: "SA", email: `sa${counter}-${Date.now()}@example.com`, password: "x", role });
  const session = await Session.create({ userId: String(user._id), role, expiresAt: new Date(Date.now() + 3600e3) });
  return signAccessToken(user, session._id);
}

module.exports = { start, call, makePartner, signPartnerToken, makeAdminToken, newKeyPair, AUDIENCE };
