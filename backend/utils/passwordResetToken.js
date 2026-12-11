// Password reset tokens (doctor route and the shared patient / staff route).
// A token is tied to the password it was issued for: once the password changes, by this token or any other
// way, the token is dead. Nothing has to be stored for that.
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const PURPOSE = "password-reset";
const RESET_MESSAGES = {
  required: "Reset token and new password are required.",
  expired: "Reset link expired. Please request a new one.",
  used: "This reset link has already been used or has expired. Please request a new one.",
  invalid: "Invalid reset token.",
};

const passwordMark = (account) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${PURPOSE}:${account._id}:${account.password || ""}`).digest("hex");

const issueResetToken = (account, role) =>
  jwt.sign({ id: String(account._id), email: account.email, role, purpose: PURPOSE, pw: passwordMark(account) },
    process.env.JWT_SECRET, { expiresIn: "15m" });

// The verified contents of a reset token, or null.
function readResetToken(token) {
  try {
    return typeof token === "string" ? jwt.verify(token, process.env.JWT_SECRET) : null;
  } catch {
    return null;
  }
}

// Finds the account a token may still be used for: { account } or { status, message }.
async function accountForReset(Model, token, role) {
  const decoded = readResetToken(token);
  if (!decoded) return { status: 401, message: RESET_MESSAGES.expired };
  if (decoded.purpose !== PURPOSE || decoded.role !== role) return { status: 400, message: RESET_MESSAGES.invalid };
  const account = decoded.id ? await Model.findById(decoded.id) : null;
  if (!account || account.email !== decoded.email || decoded.pw !== passwordMark(account)) {
    return { status: 401, message: RESET_MESSAGES.used };
  }
  return { account };
}

// Saves the new password only while the old one is still there, so of two requests with the same token one wins.
// `password` is what the model expects (Doctor hashes on save, User stores the hash). False: the token was used.
async function saveNewPassword(account, password) {
  const previous = account.password;
  account.password = password;
  account.$where = { password: previous || { $in: ["", null] } };
  try {
    await account.save();
    return true;
  } catch (err) {
    if (err?.name === "DocumentNotFoundError") return false;
    throw err;
  } finally {
    account.$where = undefined;
  }
}

module.exports = { RESET_MESSAGES, issueResetToken, readResetToken, accountForReset, saveNewPassword };
