import "./WeakNetworkNotice.css";

// Weak network, for both sides: our video is about to be or is paused, or theirs
// is. The sound is never affected.
export default function WeakNetworkNotice({ weak, paused, peerPaused, onAudioOnly, onVideoOn, onDismiss }) {
  if (!weak && !paused && !peerPaused) return null;
  return (
    <div className="hc-weak-net" role="status" data-testid="weak-network-notice">
      <span>
        {paused && "Your video is paused so the sound stays clear. "}
        {weak && "Your network is weak. "}
        {peerPaused && "Their video is paused (weak network). You can still hear them."}
      </span>
      {paused && (
        <button type="button" className="hc-weak-net__action" onClick={onVideoOn}>
          Turn video back on
        </button>
      )}
      {weak && (
        <>
          <button type="button" className="hc-weak-net__action" onClick={onAudioOnly}>
            Audio only
          </button>
          <button type="button" className="hc-weak-net__close" onClick={onDismiss} aria-label="Dismiss">
            &times;
          </button>
        </>
      )}
    </div>
  );
}
