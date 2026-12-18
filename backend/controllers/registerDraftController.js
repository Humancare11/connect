// controllers/registerDraftController.js
//
// POST /api/auth/register-draft — public. The patient register form saves what is typed here
// (debounced, on blur, and as a sendBeacon on pagehide) so admins see it live on Incomplete
// Profiles. Body: { draftId, email, name, mobile, country, state, city }; a password, or any
// other field, is ignored.
//
// Always answers 204 with no body, whatever happened: the same reply whether or not the email
// has an account (so this endpoint can't be used to find out which emails are registered),
// and a failure here must never affect the form. The one exception is 413 for a body over
// MAX_BODY_BYTES. The global express.json() parses bodies before routing, so the size is
// checked here (declared Content-Length, and the parsed body as a backstop).
const pendingRegistration = require("../utils/pendingRegistration");

const MAX_BODY_BYTES = 2048;
const DRAFT_FIELDS = ["draftId", "email", "name", "mobile", "country", "state", "city"];

function bodyTooLarge(req) {
  const declared = Number(req.headers?.["content-length"]);
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return true;
  try {
    return JSON.stringify(req.body ?? {}).length > MAX_BODY_BYTES;
  } catch {
    return true;
  }
}

const registerDraft = async (req, res) => {
  try {
    if (bodyTooLarge(req)) return res.status(413).end();

    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    const fields = {};
    for (const key of DRAFT_FIELDS) {
      if (typeof body[key] === "string") fields[key] = body[key];
    }

    await pendingRegistration.saveRegistrationDraft(req, fields);
  } catch (err) {
    console.error("registerDraft error (non-fatal):", err.message);
  }
  return res.status(204).end();
};

module.exports = { registerDraft, _internals: { MAX_BODY_BYTES, DRAFT_FIELDS } };
