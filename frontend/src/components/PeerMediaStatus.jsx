import { FiMicOff, FiVideoOff } from "react-icons/fi";
import { initialsOf, peerStatusLine } from "../utils/permissionHelp";

// Shown on the OTHER person's side (VITE_RTC_INCALL_PERMISSION_HELP): tags for
// "camera off or blocked" / "microphone off or blocked", and one short line.
// Everything disappears as soon as camOff / micOff become false.
export function PeerMediaStatus({ camOff, micOff, peerRole }) {
  if (!camOff && !micOff) return null;
  const line = peerStatusLine({ camOff, micOff, peerRole });
  return (
    <>
      <div className="hc-vc__peer-tags">
        {camOff && (
          <span className="hc-vc__peer-tag" data-testid="peer-cam-tag">
            <FiVideoOff aria-hidden="true" /> Camera off or blocked
          </span>
        )}
        {micOff && (
          <span className="hc-vc__peer-tag" data-testid="peer-mic-tag">
            <FiMicOff aria-hidden="true" /> Microphone off or blocked
          </span>
        )}
      </div>
      <p className="hc-vc__peer-line" data-testid="peer-line" role="status">
        {line}
      </p>
    </>
  );
}

// Covers a video tile: the other person's initials (their camera is off or
// blocked) or "Camera blocked" (our own camera), instead of a black box.
export function TileCover({ variant, name }) {
  if (variant === "self") {
    return (
      <div className="hc-vc__tile-cover hc-vc__tile-cover--self" data-testid="self-cam-blocked">
        <FiVideoOff aria-hidden="true" />
        <span>Camera blocked</span>
      </div>
    );
  }
  return (
    <div className="hc-vc__tile-cover" data-testid="peer-avatar">
      <span className="hc-vc__tile-avatar">{initialsOf(name)}</span>
    </div>
  );
}
