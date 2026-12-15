import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FiMicOff } from "react-icons/fi";
import {
  DEVICE_FAILURE_TEXT,
  createAutoRetryGate,
  detectBrowserKind,
  getMediaFailure,
  markAutoJoin,
  missingLabel,
  permissionProblem,
  permissionSteps,
  subscribeMediaFailure,
  watchMediaPermissions,
} from "../utils/permissionHelp";

// In-call banner for a blocked / missing microphone or camera. Rendered only
// when VITE_RTC_INCALL_PERMISSION_HELP is on (the page decides).
//
//   audioMissing / videoMissing  the local stream has no such track
//   retry()                      the page's own in-call getUserMedia retry
//   isStillMissing()             reads the page's refs after a retry
//   roomId                       for the reload marker (direct call)
//   onVisibleChange(bool)        tells the page the banner is up (hides old notice)
export default function PermissionHelpBanner({
  audioMissing,
  videoMissing,
  retry,
  isStillMissing,
  roomId,
  onVisibleChange,
  retrying = false,
}) {
  const [states, setStates] = useState({ microphone: "unknown", camera: "unknown" });
  const [changeSupported, setChangeSupported] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [busy, setBusy] = useState(false);
  const gateRef = useRef(createAutoRetryGate());
  const retryRef = useRef(retry);
  const stillRef = useRef(isStillMissing);
  const missingRef = useRef(false);
  useEffect(() => {
    retryRef.current = retry;
    stillRef.current = isStillMissing;
  });

  const failure = useSyncExternalStore(subscribeMediaFailure, getMediaFailure, () => null);
  const problem = permissionProblem({ audioMissing, videoMissing, states, failure });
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
  const attempt = useCallback(async ({ manual }) => {
    setBusy(true);
    try {
      await retryRef.current?.();
    } catch {
      // the page's retry reports its own errors
    }
    setBusy(false);
    const next = await watchMediaPermissions(navigator, () => {});
    next.stop();
    setStates(next.states);
    if (stillRef.current?.()) {
      if (manual) setShowSteps(true);
    } else {
      setShowSteps(false);
      gateRef.current.reset();
    }
  }, []);

  // Watch permission changes (Chrome/Edge/Android) and keep the states fresh.
  useEffect(() => {
    let watch = null;
    let dead = false;
    watchMediaPermissions(navigator, (next) => {
      setStates(next);
      if (missingRef.current && gateRef.current.allow()) void attempt({ manual: false });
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
      if (missingRef.current && gateRef.current.allow()) void attempt({ manual: false });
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
  const label = missingLabel({ audioMissing: problem.audio, videoMissing: problem.video });
  const working = busy || retrying;

  return (
    <div className="hc-vc__perm-help" role="alert" data-testid="permission-help">
      <div className="hc-vc__perm-help-row">
        <FiMicOff aria-hidden="true" />
        {failure ? (
          <span>{DEVICE_FAILURE_TEXT[failure]}</span>
        ) : (
        <span>
          Your {label} {problem.audio && problem.video ? "are" : "is"} blocked, so the other person
          can&apos;t {problem.audio && problem.video ? "hear or see" : problem.audio ? "hear" : "see"} you.
        </span>
        )}
        <button
          type="button"
          className="hc-vc__perm-help-btn"
          onClick={() => attempt({ manual: true })}
          disabled={working}
        >
          {working ? "Checking\u2026" : failure ? "Retry" : "Allow microphone and camera"}
        </button>
      </div>
      {showSteps && !failure && (
        <div className="hc-vc__perm-help-steps">
          <p>Your browser has them blocked. To fix it:</p>
          <ol>
            {permissionSteps(kind).map((step) => (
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
