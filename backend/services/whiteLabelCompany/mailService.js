const { sendEmail } = require("../../utils/sendEmail");
const { parseOriginList } = require("../../utils/allowedOrigins");
const { isProduction } = require("./config");

const escapeHtml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function emailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER);
}

function baseUrl() {
  return (parseOriginList(process.env.FRONTEND_URL)[0] || "http://localhost:3000").replace(/\/$/, "");
}

// The token travels in the URL fragment (#token=...): browsers never send a fragment to any server or in a
// Referer header. The page reads it and removes it from the address bar.
function buildLink(token) {
  return `${baseUrl()}/white-label-company/set-password#token=${encodeURIComponent(token)}`;
}

// Sends the invite / reset email. No password is ever sent. Returns { sent }.
// Only when NODE_ENV is not production AND email is not configured, the link is printed to the server console
// so a developer can continue; in production the token is never logged.
async function sendSetPasswordEmail({ user, partnerName, token, purpose }) {
  const link = buildLink(token);
  const invite = purpose === "invite";
  const hours = invite ? 48 : 1;
  const subject = invite ? `Your ${partnerName} dashboard access` : "Reset your dashboard password";
  const intro = invite
    ? `You have been given access to the ${partnerName} cases dashboard on Humancare Connect. Choose a password to activate it.`
    : "We received a request to reset your dashboard password.";
  const text = `${intro}\n\nOpen this link (valid for ${hours} ${hours === 1 ? "hour" : "hours"}, one use):\n${link}\n\nIf you did not expect this email, ignore it.`;
  const html = `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(link)}">Set your password</a></p><p>The link is valid for ${hours} ${hours === 1 ? "hour" : "hours"} and can be used once. If you did not expect this email, ignore it.</p>`;

  if (!isProduction() && !emailConfigured()) {
    console.log(`[wl-company dev] email not configured; set-password link for ${user.email}: ${link}`);
    return { sent: false };
  }
  try {
    await sendEmail({ to: user.email, subject, text, html });
    return { sent: true };
  } catch (err) {
    console.error(JSON.stringify({ at: "wl-company-mail-failed", user: String(user._id), error: err.message }));
    return { sent: false };
  }
}

module.exports = { sendSetPasswordEmail, buildLink, emailConfigured };
