// The React side of the private-page guard (rules and list in ./gtm.js):
//   - PrivacyReloadGate wraps the whole app. On a move inside the app from a public page (GTM loaded) to a private
//     one it renders nothing and reloads the page once, so the private page never renders next to GTM / Clarity.
//   - CallPageMark wraps the call pages: while one is on screen the gate never reloads.
//   - PublicTextWidget shows the third-party LiveChat Text widget on public pages only.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { TextWidget } from "@livechat/widget-react";
import { callPageMounted, reloadForPrivacy, shouldReloadForPrivacy, showLiveChatTextWidget } from "./gtm";

export function PrivacyReloadGate({ children }) {
  const location = useLocation();
  const reload = shouldReloadForPrivacy(location.pathname);
  useEffect(() => {
    if (reload) reloadForPrivacy();
  }, [reload, location.key]);
  return reload ? null : children;
}

export function CallPageMark({ children }) {
  useEffect(() => callPageMounted(), []);
  return children;
}

export function PublicTextWidget({ organizationId }) {
  const { pathname } = useLocation();
  if (!showLiveChatTextWidget(pathname, import.meta.env.VITE_LIVECHAT_ENABLED)) return null;
  return <TextWidget organizationId={organizationId} />;
}
