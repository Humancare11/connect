import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FiMicOff, FiVideoOff } from "react-icons/fi";
import {
  DEVICE_FAILURE_TEXT,
  bannerCopy,
  createAutoRetryGate,
  detectBrowserKind,
  getMediaFailure,
  markAutoJoin,
  permissionProblem,
  permissionSteps,
  subscribeMediaFailure,
  usefulStream,
  usermediaConstraints,
  usermediaSupported,
  watchMediaPermissions,
} from "../utils/permissionHelp";

// In-call banner for a blocked / missing microphone or camera. Rendered only
// when VITE_RTC_INCALL_PERMISSION_HELP is on (the page decides).
//
//   audioMissing / videoMissing  the local stream has no such track
//   retry(stream?)               the page's own in-call retry; with a stream (from
//                                <usermedia>) it publishes that instead of asking again
//   isStillMissing()             reads the page's refs after a retry
//   roomId                       for the reload marker (direct call)
//   onVisibleChange(bool)        tells the page the banner is up (hides old notice)
export default function PermissionHelpBanner({
  audioMissing,
  videoMissing,
  retry,
  isStillMissing,
  roomId,
  otherRole = "",
  onVisibleChange,
  retrying = false,
}) {
  const [states, setStates] = useState({ microphone: "unknown", camera: "unknown" });
  const [changeSupported, setChangeSupported] = useState(false);
  const [busy, setBusy] = useState(false);
  // Steps show only once the browser has said no again (or we gave up retrying).
  const [needSteps, setNeedSteps] = useState(false);
  const [stuck, setStuck] = useState(false);
  const umRef = useRef(null);
  const useElement = usermediaSupported();
  const gateRef = useRef(createAutoRetryGate());
  const retryRef = useRef(retry);
  const stillRef = useRef(isStillMissing);
  const missingRef = useRef(false);
  useEffect(() => {
    retryRef.current = retry;
    stillRef.current = isStillMissing;
  });

  const failure = useSyncExternalStore(subscribeMediaFailure, getMediaFailure, () => null);
  const problem = permissionProblem({ audioMissing, videoMissing, states, failure, stuck });
  useEffect(() => {
    missingRef.current = problem.any;
  }, [problem.any]);

  const kind = detectBrowserKind({
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    platform: typeof navigator !== "undefined" ? navigator.platform : "",
    maxTouchPoints: typeof navigator !== "undefined" ? navigator.maxTouchPoints : 0,
  });

  useEffect(() => {
    onVisibleChange?.(problem.any);
  }, [problem.any, onVisibleChange]);

  // One attempt: ask the browser again, then see what is still missing.
  const attempt = useCallback(async (stream) => {
    setBusy(true);
    try {
      await retryRef.current?.(stream);
    } catch {
      // the page's retry reports its own errors
    }
    setBusy(false);
    const next = await watchMediaPermissions(navigator, () => {});
    next.stop();
    setStates(next.states);
    if (stillRef.current?.()) {
      setNeedSteps(true);
    } else {
      gateRef.current.reset();
      setNeedSteps(false);
      setStuck(false);
    }
  }, []);

  // Permission says "granted" but there is still no track (the grant landed
  // while a request was in flight, or the page missed it): keep trying a few
  // times, then show the banner with Retry rather than going quiet.
  useEffect(() => {
    const grantedButMissing =
      (audioMissing && states.microphone === "granted") || (videoMissing && states.camera === "granted");
    if (!grantedButMissing || failure) return undefined;
    const timer = window.setTimeout(() => {
      if (gateRef.current.allow()) void attempt();
      else setStuck(true);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [audioMissing, videoMissing, states, failure, attempt, busy]);

  // The browser's own <usermedia> button, where it exists (Chrome 151+).
  useEffect(() => {
    const el = umRef.current;
    if (!el || !useElement) return undefined;
    try {
      el.setConstraints?.(usermediaConstraints({ audio: problem.audio, video: problem.video }));
    } catch {
      // keep the element's defaults
    }
    const onStream = () => {
      if (usefulStream(el.stream, { audio: problem.audio, video: problem.video })) void attempt(el.stream);
    };
    const onError = () => setNeedSteps(true);
    el.addEventListener("stream", onStream);
    el.addEventListener("error", onError);
    return () => {
      el.removeEventListener("stream", onStream);
      el.removeEventListener("error", onError);
    };
  }, [useElement, problem.any, problem.audio, problem.video, attempt]);

  // Watch permission changes (Chrome/Edge/Android) and keep the states fresh.
  useEffect(() => {
    let watch = null;
    let dead = false;
    watchMediaPermissions(navigator, (next) => {
      setStates(next);
      if (missingRef.current && gateRef.current.allow()) void attempt();
    }).then((w) => {
      if (dead) return w.stop();
      watch = w;
      setStates(w.states);
      setChangeSupported(w.changeSupported);
      return undefined;
    });
    return () => {
      dead = true;
      watch?.stop();
    };
  }, [attempt]);

  // Safari has no permission events: the person fixes the setting ("aA" menu
  // or the Settings app) and comes back, so retry when the page is visible /
  // focused again. Also covers browsers whose change event never fires.
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState === "hidden") return;
      if (missingRef.current && gateRef.current.allow()) void attempt();
    };
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("focus", onBack);
    };
  }, [attempt]);

  const reload = useCallback(() => {
    if (roomId) {
      try {
        markAutoJoin(window.sessionStorage, roomId);
      } catch {
        // ignore
      }
    }
    window.location.reload();
  }, [roomId]);

  if (!problem.any) return null;
  const copy = bannerCopy({ audio: problem.audio, video: problem.video, otherRole });
  const working = busy || retrying;

  return (
    <div className="hc-vc__perm-help" role="alert" data-testid="permission-help">
      <div className="hc-vc__perm-help-row">
        {problem.video && !problem.audio && !failure ? <FiVideoOff aria-hidden="true" /> : <FiMicOff aria-hidden="true" />}
        <span>{failure ? DEVICE_FAILURE_TEXT[failure] : copy.message}</span>
        {useElement && !failure ? (
          <usermedia ref={umRef} data-testid="permission-usermedia">
            <button type="button" className="hc-vc__perm-help-btn">
              {copy.button}
            </button>
          </usermedia>
        ) : (
          <button
            type="button"
            className="hc-vc__perm-help-btn"
            onClick={() => attempt()}
            disabled={working}
          >
            {working ? "Checking\u2026" : failure ? "Retry" : copy.button}
          </button>
        )}
      </div>
      {!failure && (needSteps || stuck) && (
        <div className="hc-vc__perm-help-steps">
          <p>To fix it in your browser:</p>
          <ol>
            {permissionSteps(kind, { audio: problem.audio, video: problem.video }).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {!changeSupported && (
            <button type="button" className="hc-vc__perm-help-btn" onClick={reload}>
              Reload
            </button>
          )}
        </div>
      )}
    </div>
  );
}
