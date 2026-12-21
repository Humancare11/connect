// Keeps the screen on during an active call (Screen Wake Lock API), so a phone
// does not dim and lock mid-consultation (VITE_RTC_WAKE_LOCK, off unless set).
// The browser releases the lock whenever the page is hidden; it is taken again
// when the page becomes visible. Where the API is missing it does nothing.

export function wakeLockEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

// -> { start(), stop() }. `nav` and `doc` are the browser's navigator/document
// (passed in so this is testable). `log(event, details)` is optional.
export function createScreenWakeLock({ nav, doc, log = () => {} } = {}) {
  const supported = Boolean(nav?.wakeLock?.request);
  let wanted = false;
  let sentinel = null;
  let pending = null;

  const acquire = async () => {
    if (!supported || !wanted || sentinel || pending) return;
    if (doc?.visibilityState && doc.visibilityState !== "visible") return;
    pending = nav.wakeLock
      .request("screen")
      .then((s) => {
        pending = null;
        if (!wanted) {
          s.release?.().catch?.(() => {});
          return;
        }
        sentinel = s;
        log("wake_lock_acquired");
        s.addEventListener?.("release", () => {
          if (sentinel === s) sentinel = null;
        });
      })
      .catch((err) => {
        pending = null;
        log("wake_lock_failed", { name: err?.name || "Error" });
      });
    await pending;
  };

  const onVisibility = () => {
    if (doc?.visibilityState === "visible") void acquire();
  };

  return {
    supported,
    async start() {
      if (!supported || wanted) return;
      wanted = true;
      doc?.addEventListener?.("visibilitychange", onVisibility);
      await acquire();
    },
    async stop() {
      if (!wanted) return;
      wanted = false;
      doc?.removeEventListener?.("visibilitychange", onVisibility);
      const s = sentinel;
      sentinel = null;
      if (s) {
        try {
          await s.release();
          log("wake_lock_released");
        } catch {
          // already released
        }
      }
    },
    get held() {
      return Boolean(sentinel);
    },
  };
}
