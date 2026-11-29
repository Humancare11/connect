// Runs the pre-call check once per page load (never again for a rebuilt call
// connection) and hands the finished pass / fail summary to onComplete once.
import { useEffect, useRef, useState } from "react";
import { summarizePrecheck, testRelays } from "./precallCheck";

// media: null until the page knows, then { camera, microphone } booleans, read
// from the stream the page already opened (a second one could break the first).
export function usePrecallCheck({ enabled, iceServers, media, inApp, onComplete }) {
  const [relay, setRelay] = useState(null);
  const startedRef = useRef(false);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (!enabled || startedRef.current || !iceServers) return;
    startedRef.current = true;
    void testRelays(iceServers).then(setRelay);
  }, [enabled, iceServers]);

  useEffect(() => {
    if (!enabled || reportedRef.current || !relay || !media) return;
    reportedRef.current = true;
    onComplete?.(summarizePrecheck({ media, relay, inApp }));
  }, [enabled, relay, media, inApp, onComplete]);

  return relay;
}
