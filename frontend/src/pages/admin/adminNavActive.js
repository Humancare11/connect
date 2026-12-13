import { createContext, useContext, useEffect } from "react";

// Lets a page tell the admin sidebar which entry to highlight when the address alone cannot say. A booking's detail and
// assign pages live under /admin-dashboard/appointments/:id for every booking type, but a white label house call belongs
// to House Call Requests and a clinic visit to Clinic Visit Requests. AdminLayout provides the setter.
export const NavActiveContext = createContext(() => {});

// Highlights the menu entry whose page is `path` while this page is shown (nothing when `path` is empty).
export function useNavActive(path) {
  const set = useContext(NavActiveContext);
  useEffect(() => {
    if (!path) return undefined;
    set(path);
    return () => set(null);
  }, [path, set]);
}
