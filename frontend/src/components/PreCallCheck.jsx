// The pre-call check panel. It only warns: nothing here blocks joining.
import { useState } from "react";
import { buildAndroidChromeIntentUrl, isAndroidUserAgent } from "../utils/inAppBrowser";
import { relayMessage } from "../utils/precallCheck";
import "./PreCallCheck.css";

function Row({ status, children }) {
  return (
    <li className={`hc-precall__row hc-precall__row--${status}`}>
      <span aria-hidden="true">{status === "ok" ? "✓" : status === "warn" ? "!" : "…"}</span>
      <span>{children}</span>
    </li>
  );
}

const deviceRow = (name, available) =>
  available === undefined
    ? { status: "checking", text: `Checking the ${name}...` }
    : available
      ? { status: "ok", text: `${name[0].toUpperCase()}${name.slice(1)} ready.` }
      : { status: "warn", text: `No ${name}. Allow it in your browser settings.` };

function InAppWarning({ name }) {
  const [copied, setCopied] = useState(false);
  const android = isAndroidUserAgent();
  const intentUrl = android ? buildAndroidChromeIntentUrl(window.location.href) : null;
  const copy = () =>
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => setCopied(true))
      .catch(() => {});
  return (
    <div className="hc-precall__inapp" role="status">
      <p>
        For a better call, open this page in {android ? "Chrome" : "Safari"} instead of the {name} browser.
      </p>
      <div>
        {intentUrl && <a href={intentUrl}>Open in Chrome</a>}
        <button type="button" onClick={copy}>
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>
    </div>
  );
}

// media: null or { camera, microphone }. relay: null or the testRelays result.
// inApp: pass only where the page has no in-app browser banner of its own.
export default function PreCallCheck({ media, relay, inApp, className = "" }) {
  const camera = deviceRow("camera", media?.camera);
  const microphone = deviceRow("microphone", media?.microphone);
  const connection = relayMessage(relay);
  return (
    <div className={`hc-precall ${className}`.trim()} data-testid="precall-check">
      {inApp?.isInApp && <InAppWarning name={inApp.name} />}
      <ul>
        <Row status={camera.status}>{camera.text}</Row>
        <Row status={microphone.status}>{microphone.text}</Row>
        <Row status={connection.status}>{connection.text}</Row>
      </ul>
    </div>
  );
}
