// Shown before joining when the camera or microphone failed. The join is held
// until the user picks one of these; none of them blocks the call.
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { gateChoice, isPhoneUserAgent } from "../utils/mediaGate";
import "./MediaGate.css";

function PhoneLink({ hint, link }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const phone = isPhoneUserAgent();
  const url = link || window.location.href;

  useEffect(() => {
    if (phone) return;
    QRCode.toDataURL(url, { width: 180, margin: 1 }).then(setQr).catch(() => {});
  }, [phone, url]);

  const copy = () =>
    navigator.clipboard
      ?.writeText(url)
      .then(() => setCopied(true))
      .catch(() => {});

  return (
    <div className="hc-gate__phone">
      {qr && <img src={qr} alt="QR code with the link to this call" width="180" height="180" />}
      <p>{hint}</p>
      <input readOnly value={url} aria-label="Link to this call" onFocus={(e) => e.target.select()} />
      <button type="button" onClick={copy}>
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}

export default function MediaGate({ problems, onContinue, onRetry, retrying, onLeave, phoneHint, phoneLink, className = "" }) {
  const [showPhone, setShowPhone] = useState(false);
  const { label, hint } = gateChoice(problems);
  return (
    <div className={`hc-gate ${className}`.trim()} role="alert" data-testid="media-gate">
      <strong>Your {problems.length > 1 ? "camera and microphone are" : `${problems[0]?.device} is`} not working</strong>
      <ul>
        {problems.map((problem) => (
          <li key={problem.device}>{problem.message}</li>
        ))}
      </ul>
      <button type="button" className="hc-gate__primary" onClick={onContinue} data-testid="gate-continue">
        {label}
      </button>
      <small>{hint}</small>
      <div className="hc-gate__actions">
        <button type="button" onClick={onRetry} disabled={retrying}>
          {retrying ? "Retrying..." : "Retry"}
        </button>
        <button type="button" onClick={() => setShowPhone((v) => !v)} aria-expanded={showPhone}>
          Join from your phone
        </button>
        {onLeave && (
          <button type="button" onClick={onLeave}>
            Leave
          </button>
        )}
      </div>
      {showPhone && <PhoneLink hint={phoneHint} link={phoneLink} />}
    </div>
  );
}
