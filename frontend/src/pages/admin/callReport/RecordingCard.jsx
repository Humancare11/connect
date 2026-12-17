import { useCallback, useEffect, useState } from "react";
import { fetchCallRecording, fetchRecordingLink } from "../../../features/consultationRecording/recordingApi";
import { formatDate } from "./reportUtils";

// "Recording" section of an admin call report: the saved parts of the consultation, to play or download.
// A call that dropped and rejoined has more than one part. Every play or download is logged on the server.

const STATUS_LABELS = {
  recording: "Recording now",
  pending_assembly: "Processing",
  assembling: "Processing",
  ready: "Ready",
  empty: "No video saved",
  failed: "Could not be saved",
};

function formatBytes(bytes) {
  if (!bytes) return "-";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatLength(seg) {
  if (!seg.startedAt || !seg.endedAt) return "-";
  const secs = Math.max(0, Math.round((new Date(seg.endedAt) - new Date(seg.startedAt)) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m ? `${m}m ${s}s` : `${s}s`;
}

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

export default function RecordingCard({ kind, refId }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [playing, setPlaying] = useState(null); // { no, url }
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await fetchCallRecording(kind, refId));
      setLoadError("");
    } catch (err) {
      setLoadError(errorText(err, "Could not load the recording."));
    }
  }, [kind, refId]);

  useEffect(() => {
    if (!refId) return undefined;
    let alive = true;
    fetchCallRecording(kind, refId)
      .then((d) => alive && setData(d))
      .catch((err) => alive && setLoadError(errorText(err, "Could not load the recording.")));
    return () => {
      alive = false;
    };
  }, [kind, refId]);

  const play = async (no) => {
    setBusy(`play-${no}`);
    setNotice("");
    try {
      const { url } = await fetchRecordingLink(kind, refId, no);
      setPlaying({ no, url });
    } catch (err) {
      setNotice(errorText(err, "Could not open this part."));
    } finally {
      setBusy("");
    }
  };

  const download = async (no) => {
    setBusy(`download-${no}`);
    setNotice("");
    try {
      const { url } = await fetchRecordingLink(kind, refId, no, { download: true });
      // The file is sent as an attachment, so the browser downloads it and stays on this page.
      window.location.assign(url);
    } catch (err) {
      setNotice(errorText(err, "Could not download this part."));
    } finally {
      setBusy("");
    }
  };

  const segments = data?.segments || [];

  return (
    <div className="dvc-card">
      <div className="dvc-form__title" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <div>
          <h2>Recording</h2>
          <p>Audio and video saved from the doctor's side of the call. Each play or download is logged.</p>
        </div>
        <button type="button" className="dvc-secondary" onClick={load}>
          Refresh
        </button>
      </div>

      {loadError && <div className="dvc-notice">{loadError}</div>}
      {notice && <div className="dvc-notice" style={{ marginBottom: 10 }}>{notice}</div>}

      {!loadError && data && segments.length === 0 && (
        <div className="dvc-empty">No recording was saved for this call.</div>
      )}

      {segments.length > 0 && (
        <div className="dvc-table-wrap">
          <table className="dvc-table">
            <thead>
              <tr>
                <th>Part</th>
                <th>Started</th>
                <th>Length</th>
                <th>Size</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {segments.map((seg) => (
                <tr key={seg.no}>
                  <td>{seg.no}</td>
                  <td>{formatDate(seg.startedAt)}</td>
                  <td>{formatLength(seg)}</td>
                  <td>{formatBytes(seg.bytes)}</td>
                  <td>{STATUS_LABELS[seg.status] || seg.status}</td>
                  <td>
                    {seg.status === "ready" && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button type="button" className="dvc-secondary" disabled={Boolean(busy)} onClick={() => play(seg.no)}>
                          {busy === `play-${seg.no}` ? "Opening…" : "Play"}
                        </button>
                        <button type="button" className="dvc-secondary" disabled={Boolean(busy)} onClick={() => download(seg.no)}>
                          {busy === `download-${seg.no}` ? "Preparing…" : "Download"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {playing && (
        <div style={{ marginTop: 14 }}>
          <p style={{ margin: "0 0 6px", fontSize: 13, color: "#6b7280" }}>
            Part {playing.no}. The link works for 5 minutes; press Play again if it stops loading.
          </p>
          <video
            key={playing.url}
            src={playing.url}
            controls
            autoPlay
            playsInline
            style={{ width: "100%", maxHeight: 480, background: "#000", borderRadius: 8 }}
            onError={() => setNotice("This part stopped loading. Press Play to open it again.")}
          />
        </div>
      )}
    </div>
  );
}
