// Which browser origins may call the API and open sockets. Moved unchanged from server.js.
// Used by the HTTP CORS middleware, the socket.io server and the startup S3 bucket CORS check.

const { buildAllowedOrigins, normalizeOrigin } = require("../utils/allowedOrigins");

// Allowed Origins (localhost entries are removed in production, see utils/allowedOrigins.js)
const allowedOrigins = buildAllowedOrigins();

function isLocalDevOrigin(origin) {
  try {
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

// Flutter web's dev server (flutter run -d chrome) binds a fresh random
// port every session, so it can never be tracked by a fixed allow-list
// entry the way the React app's stable Vite port (5173) can. Only relax
// this outside production — the UAT backend is shared by every
// developer's local web build, but the real deployed sites must keep the
// strict explicit allow-list.
function isOriginAllowed(origin) {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (allowedOrigins.indexOf(normalized) !== -1) return true;
  return process.env.NODE_ENV !== "production" && isLocalDevOrigin(normalized);
}

// CORS Config
const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },

  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  // X-Direct-Session: the PIN direct call's doctor seat token, sent with consultation recording uploads.
  allowedHeaders: ["Content-Type", "Authorization", "X-Auth-Role", "X-Client", "X-Direct-Session"],
};

module.exports = { allowedOrigins, isOriginAllowed, corsOptions };
