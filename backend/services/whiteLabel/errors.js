// An expected, user-facing failure of a white label call. `code` is the stable machine value the page maps to a screen
// (and the partner's developers see); `msg` is plain text with no token, health data or internal detail in it.
class WhiteLabelError extends Error {
  constructor(code, msg, status = 401) {
    super(msg || code);
    this.name = "WhiteLabelError";
    this.code = code;
    this.status = status;
  }
}

const MESSAGES = {
  token_missing: "No access token was provided.",
  token_invalid: "This link is not valid. Please go back to the app and try again.",
  token_expired: "This link has expired. Please go back to the app and try again.",
  token_reused: "This link has already been used. Please go back to the app and try again.",
  policy_inactive: "Your policy is not active, so this service is not available.",
  policy_unverified: "We can't verify your policy right now. Please try again in a moment.",
  partner_disabled: "This service is not available at the moment.",
  partner_not_live: "This service is not available at the moment.",
  account_disabled: "This account is not available.",
  refresh_invalid: "Your session has ended. Please go back to the app and try again.",
  refresh_in_progress: "Please try again.",
};

const fail = (code, status) => new WhiteLabelError(code, MESSAGES[code], status);

module.exports = { WhiteLabelError, fail, MESSAGES };
