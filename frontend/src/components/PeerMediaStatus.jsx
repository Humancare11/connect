import { FiMicOff, FiVideoOff } from "react-icons/fi";
import { initialsOf, peerLine, peerTags } from "../utils/permissionHelp";

// Shown on the OTHER person's side (VITE_RTC_INCALL_PERMISSION_HELP).
// `mic` / `cam` come from peerMediaState(): on | muted / off | blocked | guess.
// Turned off by the person: small quiet tag, no line. Blocked: warning tag + one line.
// Everything disappears as soon as the state goes back to "on".
export function PeerMediaStatus({ mic, cam, peerRole }) {
  const tags = peerTags({ mic, cam });
  if (tags.length === 0) return null;
  const line = peerLine({ mic, cam, peerRole });
  return (
    <>
      <div className="hc-vc__peer-tags">
        {tags.map((tag) => (
          <span
            key={tag.kind}
            className={`hc-vc__peer-tag${tag.level === "quiet" ? " hc-vc__peer-tag--quiet" : ""}`}
            data-testid={`peer-${tag.kind}-tag`}
            data-level={tag.level}
            aria-label={tag.label}
            title={tag.label}
          >
            {tag.kind === "cam" ? <FiVideoOff aria-hidden="true" /> : <FiMicOff aria-hidden="true" />}
            {tag.kind === "mic" && tag.level === "quiet" ? null : <span>{tag.label}</span>}
          </span>
        ))}
      </div>
      {line && (
        <p className="hc-vc__peer-line" data-testid="peer-line" role="status">
          {line}
        </p>
      )}
    </>
  );
}

// Covers a video tile instead of a black box:
//   "peer"          the other person's initials (camera off or blocked)
//   "self-blocked"  "Camera blocked" on our own tile
//   "self-off"      our own initials (we turned the camera off)
export function TileCover({ variant, name }) {
  if (variant === "self-blocked") {
    return (
      <div className="hc-vc__tile-cover hc-vc__tile-cover--self" data-testid="self-cam-blocked">
        <FiVideoOff aria-hidden="true" />
        <span>Camera blocked</span>
      </div>
    );
  }
  return (
    <div className="hc-vc__tile-cover" data-testid={variant === "self-off" ? "self-avatar" : "peer-avatar"}>
      <span className="hc-vc__tile-avatar">{initialsOf(name)}</span>
    </div>
  );
}

