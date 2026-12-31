// The line between this page and the partner's app or website that opened it.
//
// The page tells the host what happened with small JSON messages; the host answers with at most one thing (a fresh
// sign-in token). Three kinds of host are supported, all optional (the page works with none):
//   - React Native WebView   window.ReactNativeWebView.postMessage(string)
//   - Flutter webview        a JavaScriptChannel named "HumancareWhiteLabel": window.HumancareWhiteLabel.postMessage(string)
//   - iOS WKWebView          a script message handler named "humancareWhiteLabel"
//   - a website iframe       window.parent.postMessage(object, <the parent's origin>)
// No message carries a name, an email, a policy number or any health information, only event names and reasons.
// See docs/white-label-partner-guide.md.

const browserWindow = () => (typeof window !== "undefined" ? window : {});
const browserDocument = () => (typeof document !== "undefined" ? document : {});

export const BRIDGE_SOURCE = "humancare-white-label";
export const BRIDGE_VERSION = 1;
export const MESSAGE_TYPES = ["ready", "auth", "step", "booking_sent", "appointment_confirmed", "close", "token_request"];

// Which kind of host is around. Checked in this order; the first match is where messages go.
export function detectHost(win = browserWindow()) {
  if (win.ReactNativeWebView && typeof win.ReactNativeWebView.postMessage === "function") return "react-native";
  if (win.HumancareWhiteLabel && typeof win.HumancareWhiteLabel.postMessage === "function") return "flutter";
  if (win.webkit?.messageHandlers?.humancareWhiteLabel) return "ios";
  if (win.parent && win.parent !== win) return "iframe";
  return "none";
}

const PARENT_ORIGIN_KEY = "hc.wl.parentOrigin";

function normalizeHttpOrigin(value) {
  if (typeof value !== "string" || !value || value === "null") return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
    return parsed.origin && parsed.origin !== "null" ? parsed.origin : "";
  } catch {
    return "";
  }
}

function readCachedParentOrigin(win) {
  try {
    return normalizeHttpOrigin(win.sessionStorage?.getItem(PARENT_ORIGIN_KEY) || "");
  } catch {
    return "";
  }
}

function writeCachedParentOrigin(win, origin) {
  if (!origin) return;
  try {
    win.sessionStorage?.setItem(PARENT_ORIGIN_KEY, origin);
  } catch {
    /* storage blocked */
  }
}

// The origin of the page that framed us, or "" when the browser will not say. Never "*": the messages are harmless
// but there is no reason to hand them to a page we cannot name.
export function parentOrigin(win = browserWindow(), doc = browserDocument()) {
  const isFramed = Boolean(win.parent && win.parent !== win);
  try {
    const ancestor = normalizeHttpOrigin(win.location?.ancestorOrigins?.[0]);
    if (ancestor) {
      if (isFramed) writeCachedParentOrigin(win, ancestor);
      return ancestor;
    }
    const referrerOrigin = normalizeHttpOrigin(doc.referrer);
    if (referrerOrigin && referrerOrigin !== normalizeHttpOrigin(win.location?.origin)) {
      if (isFramed) writeCachedParentOrigin(win, referrerOrigin);
      return referrerOrigin;
    }
    if (isFramed) {
      const cached = readCachedParentOrigin(win);
      if (cached) return cached;
    }
  } catch {
    /* fall through */
  }
  return "";
}

export function buildMessage(type, payload = {}) {
  return { source: BRIDGE_SOURCE, version: BRIDGE_VERSION, type, ...payload };
}

// Sends one message. Returns true when it was handed to a host. Never throws: a host that is missing or misbehaving
// must not break the page.
export function postToHost(type, payload = {}, win = browserWindow(), doc = browserDocument()) {
  if (!MESSAGE_TYPES.includes(type)) return false;
  const message = buildMessage(type, payload);
  const text = JSON.stringify(message);
  try {
    switch (detectHost(win)) {
      case "react-native":
        win.ReactNativeWebView.postMessage(text);
        return true;
      case "flutter":
        win.HumancareWhiteLabel.postMessage(text);
        return true;
      case "ios":
        win.webkit.messageHandlers.humancareWhiteLabel.postMessage(message);
        return true;
      case "iframe": {
        const origin = parentOrigin(win, doc);
        if (!origin) return false;
        win.parent.postMessage(message, origin);
        return true;
      }
      default:
        return false;
    }
  } catch {
    return false;
  }
}

// A token sent back by the host (the "token_request" fallback). Accepts the shapes a native host can easily produce:
// the object { type: "token", token } or the same as a JSON string. Anything else is ignored.
export function parseHostToken(data) {
  let value = data;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return "";
    }
  }
  if (!value || typeof value !== "object" || value.type !== "token" || value.source !== BRIDGE_SOURCE) return "";
  return typeof value.token === "string" && value.token.length > 0 && value.token.length < 8192 ? value.token : "";
}

// Listens for a host token. For an iframe only the framing parent, at its own origin, is believed. Native hosts call
// window.HumancareWhiteLabelHost.setToken(token) (installed here) because they cannot post a window message.
// Returns a function that stops listening.
export function listenForHostToken(onToken, win = browserWindow(), doc = browserDocument()) {
  const fromMessage = (event) => {
    const token = parseHostToken(event.data);
    if (!token) return;
    const origin = parentOrigin(win, doc);
    if (detectHost(win) === "iframe" && (event.source !== win.parent || !origin || event.origin !== origin)) return;
    onToken(token);
  };
  const previous = win.HumancareWhiteLabelHost;
  win.HumancareWhiteLabelHost = {
    setToken: (token) => {
      const clean = typeof token === "string" && token.length > 0 && token.length < 8192 ? token : "";
      if (clean) onToken(clean);
    },
  };
  win.addEventListener("message", fromMessage);
  return () => {
    win.removeEventListener("message", fromMessage);
    if (previous) win.HumancareWhiteLabelHost = previous;
    else delete win.HumancareWhiteLabelHost;
  };
}
