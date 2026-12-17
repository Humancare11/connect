import { useEffect } from "react";
import { FiAlertTriangle, FiX } from "react-icons/fi";

// A small, non-blocking notice shown to the one person whose connection looks like a VPN or
// proxy (the server sends "vpn-hint" once, and only when CALL_REPORT_V3 is on). It never stops
// or changes the call; it can be dismissed and goes away by itself.
const VPN_HINT_TEXT = "You seem to be connected through a VPN or proxy. Turn it off for a more stable call.";
const AUTO_HIDE_MS = 45_000;

export default function VpnHintNotice({ hint, onDismiss }) {
  useEffect(() => {
    if (!hint) return undefined;
    const timer = window.setTimeout(onDismiss, AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [hint, onDismiss]);
  if (!hint) return null;
  return (
    <div className="hc-vc__vpn-hint" role="status" data-testid="vpn-hint">
      <FiAlertTriangle aria-hidden="true" />
      <span>{VPN_HINT_TEXT}</span>
      <button type="button" className="hc-vc__vpn-hint-close" onClick={onDismiss} aria-label="Dismiss">
        <FiX aria-hidden="true" />
      </button>
    </div>
  );
}
