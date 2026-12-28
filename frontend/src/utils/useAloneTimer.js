import { useEffect, useMemo, useRef, useState } from "react";
import { aloneTimings, createAloneTimer } from "./peerLeftState";

const devStorage = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

// The patient's "alone since the doctor left" countdown (see peerLeftState.js).
// Returns { timer, secondsLeft }: timer is one stable object (start / cancel /
// stillHere, safe inside socket handlers and hook deps); secondsLeft is null, or
// the seconds shown in "Are you still there?". The latest onEnd is called.
export function useAloneTimer({ enabled, onEnd }) {
  const [secondsLeft, setSecondsLeft] = useState(null);
  const onEndRef = useRef(onEnd);
  const timerRef = useRef(null);
  useEffect(() => {
    onEndRef.current = onEnd;
  });
  useEffect(() => {
    const timer = createAloneTimer({
      ...aloneTimings({ storage: devStorage(), dev: Boolean(import.meta.env.DEV) }),
      onPrompt: (s) => setSecondsLeft(s),
      onEnd: () => {
        setSecondsLeft(null);
        onEndRef.current?.();
      },
    });
    timerRef.current = timer;
    return () => {
      timer.cancel();
      timerRef.current = null;
    };
  }, []);
  const api = useMemo(
    () => ({
      start: () => {
        if (enabled) timerRef.current?.start();
      },
      cancel: () => {
        timerRef.current?.cancel();
        setSecondsLeft(null);
      },
      stillHere: () => {
        timerRef.current?.stillHere();
        setSecondsLeft(null);
      },
    }),
    [enabled],
  );
  return { timer: api, secondsLeft };
}
