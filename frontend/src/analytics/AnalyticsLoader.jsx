// Mounted once in App.jsx, on every route. Renders nothing (so prerendered and hydrated markup are unaffected) and
// works only in the browser, after hydration: loads Google Tag Manager when the visitor has accepted analytics
// cookies, on page load (consent given earlier) or as soon as the cookie banner reports "accepted".
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { CONSENT_EVENT, loadGtmIfAllowed } from "./gtm";

export default function AnalyticsLoader() {
  const { pathname } = useLocation();

  // Consent given earlier: load on the first allowed page.
  useEffect(() => {
    loadGtmIfAllowed(pathname);
  }, [pathname]);

  // Consent given now, through the cookie banner (on the page the visitor is on at that moment).
  useEffect(() => {
    const onConsent = (event) => {
      if (event?.detail?.value === "accepted") loadGtmIfAllowed(window.location.pathname);
    };
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  return null;
}
