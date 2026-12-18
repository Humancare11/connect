// Drives mediaHealth.js for a call page. It only observes: it never stops,
// replaces or changes a track.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  countDevices,
  createCameraMonitor,
  createReportThrottle,
  mediaErrorEntries,
  subscribeMediaResults,
  trackEndedEntry,
} from "./mediaHealth";

const CHECK_MS = 2000;

// getStream / camWanted / cameraError / suspended are read on every check.
// report(entry) goes to the call report; onCameraStopped(bool) tells the peer.
export function useMediaHealth({ enabled, active, getStream, camWanted, cameraError, suspended, report, onCameraStopped }) {
  const [problem, setProblem] = useState(null);
  const stoppedRef = useRef(false);
  const callbacks = useRef({});
  // The newest functions from the page, without restarting the watch.
  useEffect(() => {
    callbacks.current = { getStream, camWanted, cameraError, suspended, report, onCameraStopped };
  });

  useEffect(() => {
    if (!enabled || !active) return undefined;
    const monitor = createCameraMonitor();
    const allow = createReportThrottle();
    const watched = new WeakSet();
    const send = (entry) => {
      if (allow(entry)) callbacks.current.report(entry);
    };
    const check = () => {
      const now = callbacks.current;
      const stream = now.getStream();
      stream?.getTracks().forEach((track) => {
        if (watched.has(track)) return;
        watched.add(track);
        // Fires only when the device or browser ends it, not on track.stop().
        if (track.readyState === "ended") send(trackEndedEntry(track));
        else track.addEventListener?.("ended", () => send(trackEndedEntry(track)), { once: true });
      });
      if (now.suspended?.()) return;
      const next = monitor.update({ stream, camWanted: now.camWanted(), cameraError: now.cameraError(stream) });
      setProblem((prev) => (prev?.reason === next?.reason && prev?.audio === next?.audio ? prev : next));
      if (Boolean(next) !== stoppedRef.current) {
        stoppedRef.current = Boolean(next);
        now.onCameraStopped(stoppedRef.current);
      }
    };
    const onDeviceChange = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        send({ event: "devices_changed", ...countDevices(devices) });
      } catch {
        // Counts are a nicety: never let them disturb the call.
      }
    };
    const unsubscribe = subscribeMediaResults((result) => mediaErrorEntries(result).forEach(send));
    navigator.mediaDevices?.addEventListener?.("devicechange", onDeviceChange);
    const timer = setInterval(check, CHECK_MS);
    return () => {
      clearInterval(timer);
      unsubscribe();
      navigator.mediaDevices?.removeEventListener?.("devicechange", onDeviceChange);
      stoppedRef.current = false;
      setProblem(null);
    };
  }, [enabled, active]);

  // Say it again (the peer rejoined, or another message overwrote it).
  const announce = useCallback(() => {
    if (stoppedRef.current) callbacks.current.onCameraStopped(true);
  }, []);

  return { problem, stoppedRef, announce };
}
