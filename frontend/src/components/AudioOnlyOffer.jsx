import "./AudioOnlyOffer.css";

// Shown when even the smallest picture does not get through. A choice, never
// automatic: it uses the page's normal camera-off button.
export default function AudioOnlyOffer({ onAccept, onDismiss }) {
  return (
    <div className="hc-audio-only" role="status" data-testid="audio-only-offer">
      <span>Your connection is weak. Turning your camera off may help the sound.</span>
      <div className="hc-audio-only__actions">
        <button type="button" className="hc-audio-only__accept" onClick={onAccept}>
          Turn camera off
        </button>
        <button type="button" className="hc-audio-only__dismiss" onClick={onDismiss}>
          Not now
        </button>
      </div>
    </div>
  );
}
