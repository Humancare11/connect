// The React side of the tracker guard: Tag Manager on public pages, the LiveChat Text widget on public pages, the
// reload gate for public -> private moves, and the mark a call page sets while it is on screen.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { TextWidget } from "@livechat/widget-react";
import { isPrivatePath } from "./privatePaths.js";
import { callPageMounted, loadTagManager, markTrackerLoaded, reloadForPrivacy, shouldReloadForPrivacy } from "./trackers.js";

export function TagManagerLoader() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!isPrivatePath(pathname)) loadTagManager({ pathname });
  }, [pathname]);
  return null;
}

// The third-party LiveChat (Text) widget: public pages only, whatever VITE_LIVECHAT_ENABLED says. With
// VITE_LIVECHAT_ENABLED=true it is replaced everywhere by the in-house chat, as before.
export function PublicTextWidget({ organizationId }) {
  const { pathname } = useLocation();
  const show = import.meta.env.VITE_LIVECHAT_ENABLED !== "true" && !isPrivatePath(pathname);
  useEffect(() => {
    if (show) markTrackerLoaded();
  }, [show]);
  return show ? <TextWidget organizationId={organizationId} /> : null;
}

// Wraps the app's routes. On a move from a public page (trackers loaded) to a private one it renders nothing and
// reloads the page once, so the private page never renders beside a tracker and no call can start before the reload.
export function PrivacyReloadGate({ children }) {
  const location = useLocation();
  const reload = shouldReloadForPrivacy(location.pathname);
  useEffect(() => {
    if (reload) reloadForPrivacy();
  }, [reload, location.key]);
  return reload ? null : children;
}

// Set around a call page: while it is on screen the gate never reloads.
export function CallPageMark({ children }) {
  useEffect(() => callPageMounted(), []);
  return children;
}
