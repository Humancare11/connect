import { useEffect, useRef, useState } from "react";
import { createConsultationRecorder } from "./consultationRecorder";
import { createRecordingApi, fetchRecordingSettings } from "./recordingApi";

// How long the other side may be gone (a network drop, a reconnect) before the current part is closed. A drop
// shorter than this keeps recording into the same part, so a shaky call does not end up in dozens of files.
const STOP_AFTER_DISCONNECT_MS = 60 * 1000;

// Runs the consultation recorder on the doctor's side of a call.
//   enabled: this page is the doctor's side and the call page is open.
//   active: both people are connected right now.
// Returns whether a recording is running, for the "Recording" sign.
export function useConsultationRecording({
  enabled,
  active,
  kind,
  refId,
  getSessionToken,
  getLocalStream,
  getRemoteStream,
  remoteLabel,
  localLabel,
}) {
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef(null);
  const stopTimerRef = useRef(null);
  // The latest getters, so a running recorder always reads the call's current streams and token.
  const gettersRef = useRef({ getSessionToken, getLocalStream, getRemoteStream });
  useEffect(() => {
    gettersRef.current = { getSessionToken, getLocalStream, getRemoteStream };
  });
  // Set once the server says recording is off, or the browser can't record: no new attempts on this page.
  const gaveUpRef = useRef(false);

  useEffect(() => {
    const clearStopTimer = () => {
      if (stopTimerRef.current) {
        clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }
    };
    const stopNow = () => {
      clearStopTimer();
      const rec = recorderRef.current;
      recorderRef.current = null;
      if (rec) {
        rec.stop().catch?.(() => {});
        // The recorder's own state updates are ignored once it is no longer the current one, so clear the sign here.
        setIsRecording(false);
      }
    };

    if (!enabled || !refId || !kind) {
      stopNow();
      return undefined;
    }

    if (active) {
      clearStopTimer();
      const current = recorderRef.current;
      const running = current && ["starting", "recording"].includes(current.state);
      if (!running && !gaveUpRef.current) {
        const recorder = createConsultationRecorder({
          recordingApi: createRecordingApi({ kind, refId, getSessionToken: () => gettersRef.current.getSessionToken?.() }),
          getLocalStream: () => gettersRef.current.getLocalStream?.(),
          getRemoteStream: () => gettersRef.current.getRemoteStream?.(),
          remoteLabel,
          localLabel,
          onStateChange: (state, detail) => {
            if (recorderRef.current !== recorder) return;
            setIsRecording(state === "recording");
            if (detail?.code === "disabled" || detail?.code === "unsupported") gaveUpRef.current = true;
            if (state === "failed" || state === "stopped") recorderRef.current = null;
          },
        });
        recorderRef.current = recorder;
        recorder.start().catch(() => {});
      }
    } else if (recorderRef.current && !stopTimerRef.current) {
      stopTimerRef.current = setTimeout(() => {
        stopTimerRef.current = null;
        const rec = recorderRef.current;
        recorderRef.current = null;
        setIsRecording(false);
        if (rec) rec.stop().catch?.(() => {});
      }, STOP_AFTER_DISCONNECT_MS);
    }
    return undefined;
  }, [enabled, active, kind, refId, remoteLabel, localLabel]);

  // Leaving the call page ends the part (the upload of what is left carries on in the background).
  useEffect(
    () => () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      const rec = recorderRef.current;
      recorderRef.current = null;
      if (rec) rec.stop({ flushTimeoutMs: 10000 }).catch?.(() => {});
    },
    [],
  );

  return { isRecording };
}

// Whether the "this consultation is recorded" notice should show on this call. Asked once per page.
export function useRecordingNotice(enabled = true) {
  const [notice, setNotice] = useState(false);
  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    fetchRecordingSettings().then((s) => {
      if (alive) setNotice(Boolean(s.enabled && s.notice));
    });
    return () => {
      alive = false;
    };
  }, [enabled]);
  return notice;
}
