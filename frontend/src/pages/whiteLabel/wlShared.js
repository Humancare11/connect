// Small shared pieces of the white label pages that are not components (kept apart so components can hot-reload).
import { createContext, useContext, useSyncExternalStore } from "react";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { formatWhen } from "../../utils/whiteLabel/appointmentTime";
import { whenLabel } from "../../utils/whiteLabel/visitFlow";
import { DESKTOP_QUERY, isDesktopLayout } from "../../utils/whiteLabel/desktopLayout";
import { detectHost } from "../../utils/whiteLabel/hostBridge";

export const NotifyContext = createContext({ unread: 0, items: [], toast: null, dismissToast() {}, markRead() {} });
export const useNotify = () => useContext(NotifyContext);

// "/white-label/<slug>"
export const useBase = () => `/white-label/${useWhiteLabel().slug}`;

// The readable time of a visit card: "As soon as possible" while it is still a pending ASAP request, else "12 Dec 2026 · 10:30 AM".
export const whenText = (card) => {
  if (card.asap && card.stage === "pending") return "As soon as possible";
  const w = formatWhen(card);
  return w.date && w.time ? `${w.date} · ${w.time}` : whenLabel(card.date, card.time);
};

// Desktop layout (top menu, wide screens) or the phone screen. Desktop only in a browser window at least 900px wide,
// never in a partner's app WebView; it follows the window as it is resized.
const wideNow = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(DESKTOP_QUERY).matches;
const onWideChange = (callback) => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};
export const useDesktop = () => isDesktopLayout(useSyncExternalStore(onWideChange, wideNow, () => false), detectHost());
