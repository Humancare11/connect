// What the customer sees for each failure. `code` is the stable value the backend sends (services/whiteLabel/errors.js);
// the text is written for a traveller who tapped "Talk to a doctor", not for a developer. `retry` offers "Try again"
// where trying the same thing again can help (a temporary problem), `reason` is what the host app is told.

export const ERROR_SCREENS = {
  token_missing: {
    title: "Please open this from your app",
    body: "This page opens from your insurance app or website. Go back and tap the doctor option again.",
    reason: "no_token",
  },
  token_invalid: {
    title: "This link is not valid",
    body: "We could not confirm this link. Go back to your app and tap the doctor option again.",
    reason: "invalid",
  },
  token_expired: {
    title: "This link has expired",
    body: "For your safety the link only works for a few minutes. Go back to your app and tap the doctor option again.",
    reason: "expired",
  },
  token_reused: {
    title: "This link was already used",
    body: "Each link works once. Go back to your app and tap the doctor option again.",
    reason: "reused",
  },
  policy_inactive: {
    title: "Your policy is not active",
    body: "The doctor service is available only while your policy is active. Please contact your insurer if you think this is a mistake.",
    reason: "policy_inactive",
  },
  policy_unverified: {
    title: "We can't verify your policy right now",
    body: "Please try again in a moment.",
    reason: "policy_unverified",
    retry: true,
  },
  partner_disabled: {
    title: "This service is not available",
    body: "The doctor service is not available at the moment. Please try again later.",
    reason: "unavailable",
  },
  partner_not_live: {
    title: "This service is not available",
    body: "The doctor service is not available at the moment. Please try again later.",
    reason: "unavailable",
  },
  account_disabled: {
    title: "This account is not available",
    body: "Please contact your insurer for help.",
    reason: "account_disabled",
  },
  session_ended: {
    title: "Your session has ended",
    body: "For your safety the session ended. Go back to your app and tap the doctor option again.",
    reason: "session_expired",
  },
  rate_limited: {
    title: "Too many attempts",
    body: "Please wait a few minutes and try again.",
    reason: "rate_limited",
    retry: true,
  },
  network: {
    title: "No connection",
    body: "We could not reach the service. Check your connection and try again.",
    reason: "network",
    retry: true,
  },
  unknown: {
    title: "Something went wrong",
    body: "Please go back and try again.",
    reason: "error",
    retry: true,
  },
};

// A failed API call -> one of the codes above.
export function errorCodeFromResponse(error) {
  const status = error?.response?.status;
  const code = error?.response?.data?.code;
  if (code && ERROR_SCREENS[code]) return code;
  if (code === "refresh_invalid") return "session_ended";
  if (status === 429) return "rate_limited";
  if (!error?.response) return "network";
  return "unknown";
}

export const screenFor = (code) => ERROR_SCREENS[code] || ERROR_SCREENS.unknown;
