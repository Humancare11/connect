import { useEffect } from "react";
import { createScreenWakeLock } from "./screenWakeLock";

// Holds a screen wake lock while `active` is true (see screenWakeLock.js).
export function useScreenWakeLock(active, { enabled, log } = {}) {
  useEffect(() => {
    if (!enabled || !active || typeof navigator === "undefined") return undefined;
    const lock = createScreenWakeLock({ nav: navigator, doc: document, log });
    void lock.start();
    return () => {
      void lock.stop();
    };
    // log is a debug sink; a new one must not drop and retake the lock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, active]);
}
