// Watches how the outgoing media is arriving and lowers / restores the camera
// quality (adaptiveVideo.js). Returns whether to offer audio-only; it never
// turns the camera off by itself.
import { useCallback, useEffect, useRef, useState } from "react";
import { applyVideoLevel, applyVideoPause, createAdaptiveVideo, sendingStats, VIDEO_LEVELS } from "./adaptiveVideo";

const CHECK_MS = 2000;

// full: the page's normal camera tuning (a constant). isSuspended(): true while
// the sender is not ours to touch (screen sharing).
export function useAdaptiveVideo({ enabled, videoPause = false, pcRef, full, isSuspended, onPausedChange }) {
  const [paused, setPaused] = useState(false);
  const [atBottom, setAtBottom] = useState(false);
  const controllerRef = useRef(null);
  const pausedRef = useRef(false);
  const onPausedRef = useRef(onPausedChange);
  useEffect(() => {
    onPausedRef.current = onPausedChange;
  });
  const [offer, setOffer] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const suspendedRef = useRef(isSuspended);
  suspendedRef.current = isSuspended;

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = createAdaptiveVideo({ videoPause });
    controllerRef.current = controller;
    let busy = false;
    const cameraSender = (pc) => pc.getSenders().find((s) => s.track?.kind === "video");
    const showPaused = (value) => {
      if (pausedRef.current === value) return;
      pausedRef.current = value;
      setPaused(value);
      onPausedRef.current?.(value);
    };
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        const pc = pcRef.current;
        if (!pc || pc.connectionState !== "connected" || suspendedRef.current?.()) {
          controller.pause();
          // A screen share must be sent even if the camera was paused.
          if (videoPause && pc?.connectionState === "connected") {
            await applyVideoPause(cameraSender(pc), false);
            showPaused(false);
          }
          return;
        }
        const report = await pc.getStats();
        const stats = sendingStats(report, pausedRef.current ? "audio" : undefined);
        const { level, offerAudioOnly, paused: shouldPause = false } = controller.update(Date.now(), stats);
        if (suspendedRef.current?.() || pcRef.current !== pc) return;
        const sender = cameraSender(pc);
        if (await applyVideoLevel(sender, level, full)) console.info(`[adaptive-video] level ${level}`);
        if (videoPause) {
          // Every tick, so a rebuilt connection is paused again too.
          await applyVideoPause(sender, shouldPause);
          showPaused(shouldPause);
          setAtBottom(level === VIDEO_LEVELS.length - 1);
        }
        setOffer(offerAudioOnly);
        // The network recovered: a later bad spell may offer it again.
        if (videoPause ? level < VIDEO_LEVELS.length - 1 : !offerAudioOnly) setDismissed(false);
      } catch (err) {
        console.warn("[adaptive-video]", err?.message || err);
      } finally {
        busy = false;
      }
    }, CHECK_MS);
    return () => {
      clearInterval(timer);
      controllerRef.current = null;
      pausedRef.current = false;
      setPaused(false);
      setAtBottom(false);
      setOffer(false);
    };
  }, [enabled, videoPause, pcRef, full]);

  // The two buttons. They act at once; the next check keeps it that way.
  const setManual = useCallback(
    (off) => {
      const controller = controllerRef.current;
      if (!controller) return;
      if (off) controller.audioOnly();
      else controller.videoOn(Date.now());
      pausedRef.current = off;
      setPaused(off);
      setDismissed(false);
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === "video");
      applyVideoPause(sender, off).catch((err) => console.warn("[adaptive-video]", err?.message || err));
      onPausedRef.current?.(off);
    },
    [pcRef],
  );

  const dismiss = useCallback(() => setDismissed(true), []);
  return {
    // With video pause on, the weak-network notice replaces the old offer.
    offerAudioOnly: !videoPause && offer && !dismissed,
    dismiss,
    weak: videoPause && atBottom && !paused && !dismissed,
    paused,
    audioOnly: () => setManual(true),
    videoOn: () => setManual(false),
  };
}
