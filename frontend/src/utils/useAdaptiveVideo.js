// Watches how the outgoing media is arriving and lowers / restores the camera
// quality (adaptiveVideo.js). Returns whether to offer audio-only; it never
// turns the camera off by itself.
import { useCallback, useEffect, useRef, useState } from "react";
import { applyVideoLevel, createAdaptiveVideo, sendingStats } from "./adaptiveVideo";

const CHECK_MS = 2000;

// full: the page's normal camera tuning (a constant). isSuspended(): true while
// the sender is not ours to touch (screen sharing).
export function useAdaptiveVideo({ enabled, pcRef, full, isSuspended }) {
  const [offer, setOffer] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const suspendedRef = useRef(isSuspended);
  suspendedRef.current = isSuspended;

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = createAdaptiveVideo();
    let busy = false;
    const timer = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        const pc = pcRef.current;
        if (!pc || pc.connectionState !== "connected" || suspendedRef.current?.()) {
          controller.pause();
          return;
        }
        const report = await pc.getStats();
        const { level, offerAudioOnly } = controller.update(Date.now(), sendingStats(report));
        if (suspendedRef.current?.() || pcRef.current !== pc) return;
        const sender = pc.getSenders().find((s) => s.track?.kind === "video");
        if (await applyVideoLevel(sender, level, full)) console.info(`[adaptive-video] level ${level}`);
        setOffer(offerAudioOnly);
        // The network recovered: a later bad spell may offer it again.
        if (!offerAudioOnly) setDismissed(false);
      } catch (err) {
        console.warn("[adaptive-video]", err?.message || err);
      } finally {
        busy = false;
      }
    }, CHECK_MS);
    return () => {
      clearInterval(timer);
      setOffer(false);
    };
  }, [enabled, pcRef, full]);

  const dismiss = useCallback(() => setDismissed(true), []);
  return { offerAudioOnly: offer && !dismissed, dismiss };
}
