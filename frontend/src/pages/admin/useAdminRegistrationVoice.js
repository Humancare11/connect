import { useEffect } from "react";
import { io } from "socket.io-client";
import { getUserAuthToken } from "../../api";
import { onTabMessage, postToTabs } from "../../utils/crossTab";
import { speakAlone } from "../../utils/speakAlone";
import { ALERT_EVENT, askForAlerts, PHRASES, takeAlert } from "../partnerPortal/alerts";
import { createRegistrationVoice } from "./registrationVoice";

// Speaks "New patient registered" on every admin dashboard page (see registrationVoice.js for the rules).
// The same connection and the same queue speak the alerts of partner cases, so two voices never talk at the same time.
// Own small connection to the main Socket.IO server, like the Email page's: it never touches the shared socket the
// video call pages use, and a refused or failed connection only means no voice. One connection per browser tab, kept
// across page changes (each admin page mounts its own AdminLayout) and closed a few seconds after the last one goes.
const parseTransports = (value) => {
  const list = String(value || "").split(",").map((t) => t.trim()).filter(Boolean);
  return list.length ? list : ["polling", "websocket"];
};
const adminToken = () => getUserAuthToken("admin") || getUserAuthToken("superadmin") || "";

let refs = 0;
let releaseTimer = null;
let socket = null;
let offTabs = null;
let voice = null;
let registrations = false; // the Live Chat page listens only to partner cases

function connect() {
  if (socket) return;
  voice = voice || createRegistrationVoice({
    speak: (text, options) => speakAlone(text, options),
    post: postToTabs,
    isVisible: () => typeof document === "undefined" || document.visibilityState === "visible",
    isActivated: () => (typeof navigator !== "undefined" && navigator.userActivation ? navigator.userActivation.hasBeenActive : true),
  });
  offTabs = onTabMessage((message) => voice.handleTabMessage(message));
  const url = import.meta.env.VITE_SOCKET_URL || window.location.origin;
  socket = io(url, {
    path: "/socket.io/",
    transports: parseTransports(import.meta.env.VITE_SOCKET_TRANSPORTS),
    withCredentials: true,
    reconnection: true,
    reconnectionDelayMax: 30000,
    // A function, so every (re)connect sends the current token.
    auth: (cb) => cb({ token: adminToken() }),
  });
  socket.on("connect", () => {
    socket.emit("admin-alerts-watch", { token: adminToken() });
    askForAlerts(import.meta.env.VITE_API_URL);
  });
  socket.on("admin-user-registered", (payload) => {
    try {
      if (registrations) voice.handleEvent(payload);
    } catch {
      /* a voice problem must never affect the dashboard */
    }
  });
  socket.on(ALERT_EVENT, (alert) => {
    try {
      if (takeAlert(alert, "team")) voice.handleEvent(alert, PHRASES[alert.type]);
    } catch {
      /* the same */
    }
  });
}

function disconnect() {
  offTabs?.();
  offTabs = null;
  socket?.off();
  socket?.disconnect();
  socket = null;
  registrations = false;
}

function useAlerts(user, withRegistrations) {
  const allowed = Boolean(user) && ["admin", "superadmin"].includes(user.role);
  useEffect(() => {
    if (!allowed) return undefined;
    refs += 1;
    clearTimeout(releaseTimer);
    connect();
    if (withRegistrations) registrations = true;
    return () => {
      refs -= 1;
      if (refs <= 0) releaseTimer = setTimeout(() => refs <= 0 && disconnect(), 3000);
    };
  }, [allowed, withRegistrations]);
}

export const useAdminRegistrationVoice = (user) => useAlerts(user, true);
export const usePartnerCaseVoice = (user) => useAlerts(user, false);
