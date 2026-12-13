import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { companyApi, setExpiredHandler } from "./companyApi";

const Ctx = createContext(null);
// eslint-disable-next-line react-refresh/only-export-components
export const useCompany = () => useContext(Ctx);

// status: "loading" (asking the server), "anon" (not signed in), "ready" (signed in).
// `expired` is true when a signed-in session ended on its own, so the login page can say so.
export function CompanyProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null, expired: false });

  const end = useCallback((expired) => setState((s) => ({ status: "anon", user: null, expired: expired && s.status === "ready" })), []);

  useEffect(() => {
    setExpiredHandler(() => end(true));
    let live = true;
    companyApi.me()
      .then((r) => live && setState({ status: "ready", user: r.data.user, expired: false }))
      .catch(() => live && setState({ status: "anon", user: null, expired: false }));
    return () => { live = false; setExpiredHandler(null); };
  }, [end]);

  const signIn = useCallback(async (email, password) => {
    const r = await companyApi.login(email, password);
    setState({ status: "ready", user: r.data.user, expired: false });
  }, []);

  // Signs out on the server (cookies are cleared there) and drops everything held in memory.
  const signOut = useCallback(async () => {
    try { await companyApi.logout(); } catch { /* the cookies expire on their own; the page state is cleared anyway */ }
    setState({ status: "anon", user: null, expired: false });
  }, []);

  const value = useMemo(() => ({ ...state, signIn, signOut }), [state, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
