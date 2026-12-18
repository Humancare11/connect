// The page's two live feeds, shared by its screens: the patient's visits (refreshed on a timer, so a status change shows
// without a reload) and the bell (notifications, which also raise the in-app toast).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../../api";
import { fetchAppointments, fetchNotifications, markNotificationsRead } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";

const VISITS_MS = 20 * 1000;
const NOTIFY_MS = 30 * 1000;
const TOAST_MS = 6500;
// Bell items that raise a toast when they arrive while the page is open.
export const TOAST_TYPES = ["assigned", "confirmed", "documents", "rescheduled", "completed"];

// { loading, error, items, reload }: every visit except cancelled ones, newest rules as the server sorts them.
export function useWlVisits({ poll = true } = {}) {
  const { version } = useWhiteLabel();
  const [state, setState] = useState({ loading: true, error: "", items: [] });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!poll) return undefined;
    const id = setInterval(() => document.visibilityState !== "hidden" && setTick((n) => n + 1), VISITS_MS);
    return () => clearInterval(id);
  }, [poll]);

  useEffect(() => {
    let live = true;
    fetchAppointments().then(
      (data) => live && setState({ loading: false, error: "", items: data.items || [] }),
      () => live && setState((s) => ({ loading: false, error: s.items.length ? "" : "Could not load your visits. Please try again.", items: s.items }))
    );
    return () => {
      live = false;
    };
  }, [version, tick]);

  return { ...state, reload };
}

// The bell and the toast. `onToast(item)` is called once for each new item of a toast type; the first load only
// remembers what already exists, so opening the page never toasts old news.
export function useWlNotifications() {
  const { version } = useWhiteLabel();
  const [data, setData] = useState({ unread: 0, items: [] });
  const [toast, setToast] = useState(null);
  const [tick, setTick] = useState(0);
  const seen = useRef(null);
  const timer = useRef(null);

  useEffect(() => {
    const id = setInterval(() => document.visibilityState !== "hidden" && setTick((n) => n + 1), NOTIFY_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    let live = true;
    fetchNotifications().then(
      (next) => {
        if (!live) return;
        const items = next.items || [];
        setData({ unread: next.unread || 0, items });
        if (seen.current === null) {
          seen.current = new Set(items.map((n) => n.id));
          return;
        }
        const fresh = items.filter((n) => !seen.current.has(n.id) && TOAST_TYPES.includes(n.type));
        items.forEach((n) => seen.current.add(n.id));
        if (fresh.length) {
          setToast(fresh[0]);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setToast(null), TOAST_MS);
        }
      },
      () => {} // The bell is extra: a failed check keeps what it showed.
    );
    return () => {
      live = false;
    };
  }, [version, tick]);

  const markRead = useCallback(() => {
    markNotificationsRead().then(
      () => setData((d) => ({ ...d, unread: 0 })),
      () => {}
    );
  }, []);
  const dismissToast = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  return useMemo(() => ({ ...data, toast, dismissToast, markRead, refresh }), [data, toast, dismissToast, markRead, refresh]);
}

// Does the patient have any signed visit note (or a note still being written)? Read from the same list the Notes page
// shows (/api/consultation-reports/mine), so the white label wrapper can draw its own empty state without touching the
// shared Visit Notes component. { loading, empty }; an error counts as "not empty", so the shared list shows its own error.
export function useWlNotesEmpty() {
  const { version } = useWhiteLabel();
  const [state, setState] = useState({ loading: true, empty: false });
  useEffect(() => {
    let live = true;
    api.get("/api/consultation-reports/mine", { authRole: "whitelabel" }).then(
      (res) => live && setState({ loading: false, empty: !(res.data?.reports || []).length && !(res.data?.pending || []).length }),
      () => live && setState({ loading: false, empty: false })
    );
    return () => {
      live = false;
    };
  }, [version]);
  return state;
}
