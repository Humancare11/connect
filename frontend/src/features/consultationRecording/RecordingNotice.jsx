import "./RecordingNotice.css";

// A small sign at the top of the call. The doctor sees "Recording" while their browser records; the patient sees
// that the consultation is recorded. It informs only: it asks nothing and blocks nothing.
export default function RecordingNotice({ recording = false, notice = false }) {
  if (!recording && !notice) return null;
  return (
    <div className="recording-notice" role="status" aria-live="polite">
      <span className={`recording-notice__dot${recording ? " recording-notice__dot--live" : ""}`} aria-hidden="true" />
      <span>{recording ? "Recording" : "This consultation is recorded"}</span>
    </div>
  );
}
