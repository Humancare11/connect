import { FiPhoneOff } from "react-icons/fi";
import { endedCopy } from "../utils/peerLeftState";

// "Are you still there?" (Meet style): shown to the patient after 5 min alone
// once the doctor has left. VITE_RTC_PEER_LEFT_STATES.
export function AlonePrompt({ secondsLeft, onStay, onLeave }) {
  if (secondsLeft == null) return null;
  return (
    <div className="hc-vc__reconnect-stalled-notice hc-vc__alone-prompt" role="alertdialog" data-testid="alone-prompt">
      <span>
        <FiPhoneOff />
      </span>
      <span>
        Are you still there? The consultation ends in {secondsLeft} s.
      </span>
      <button type="button" className="hc-vc__rx-btn-primary" onClick={onStay}>
        Stay in the call
      </button>
      <button type="button" className="hc-vc__rx-btn-ghost" onClick={onLeave}>
        Leave
      </button>
    </div>
  );
}

// The final screen. reason: "alone" | "admin" | "completed".
export function ConsultationEndedScreen({ reason, onRejoin, onHome, homeLabel = "Return home" }) {
  const copy = endedCopy(reason);
  return (
    <div className="hc-vc__gate" data-testid="consultation-ended" data-reason={reason}>
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      {onRejoin && (
        <button type="button" className="hc-vc__gate-btn" onClick={onRejoin}>
          Rejoin
        </button>
      )}
      <button type="button" className="hc-vc__gate-btn" onClick={onHome}>
        {homeLabel}
      </button>
    </div>
  );
}
