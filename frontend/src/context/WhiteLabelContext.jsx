import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { setAuthTokenForRole, clearAuthTokenForRole, setWhiteLabelRefreshHandler } from "../api";
import * as whiteLabelApi from "../api/whiteLabelApi";
import { createSessionManager } from "../utils/whiteLabel/sessionManager";
import { takeTokenFromLocation } from "../utils/whiteLabel/tokenFromHash";
import { saveRefreshToken, readRefreshToken, clearSession } from "../utils/whiteLabel/sessionStore";
import { postToHost, listenForHostToken } from "../utils/whiteLabel/hostBridge";
import { screenFor } from "../utils/whiteLabel/errorScreens";

const WhiteLabelContext = createContext(null);

const HOST_TOKEN_WAIT_MS = 8000;
// Only these end a session for good; the host may be able to give us a fresh link for them.
const RECOVERABLE_WITH_HOST = new Set(["session_ended"]);

// One runtime per partner slug for the life of the page. React may mount the provider twice (StrictMode in development)
// but the sign-in link can be read from the address only once and works only once, so the sign-in itself must run once.
const runtimes = new Map();

function runtimeFor(slug) {
  if (!runtimes.has(slug)) {
    runtimes.set(slug, {
      manager: createSessionManager({
        slug,
        client: whiteLabelApi,
        store: { save: saveRefreshToken, read: readRefreshToken, clear: clearSession },
        setAccessToken: (token) => setAuthTokenForRole("whitelabel", token, ""),
        clearAccessToken: () => clearAuthTokenForRole("whitelabel"),
      }),
      boot: null,
      pendingToken: "", // the partner link, kept in memory only until sign-in succeeds, so "try again" works
    });
  }
  return runtimes.get(slug);
}

// The runtime is plain page-lifetime state, changed only through these helpers.
const forgetPendingToken = (runtime) => { runtime.pendingToken = ""; };
const resetBoot = (runtime) => { runtime.boot = null; };
function startBoot(runtime) {
  if (!runtime.boot) {
    const fromAddress = takeTokenFromLocation();
    if (fromAddress) runtime.pendingToken = fromAddress;
    runtime.boot = (runtime.pendingToken ? runtime.manager.signIn(runtime.pendingToken) : runtime.manager.resume()).catch((error) => {
      runtime.boot = null;
      throw error;
    });
  }
  return runtime.boot;
}

// Resolves with a token from the host app, or "" after `ms`.
function waitForHostToken(ms) {
  return new Promise((resolve) => {
    let stop = () => {};
    const timer = setTimeout(() => {
      stop();
      resolve("");
    }, ms);
    stop = listenForHostToken((token) => {
      clearTimeout(timer);
      stop();
      resolve(token);
    });
  });
}

export function WhiteLabelProvider({ slug, children }) {
  const runtime = runtimeFor(slug);
  const [state, setState] = useState({ status: "loading", errorCode: "", session: null, branding: null, version: 0 });
  const mounted = useRef(true);

  const safeSet = useCallback((next) => {
    if (mounted.current) setState((prev) => ({ ...prev, ...(typeof next === "function" ? next(prev) : next) }));
  }, []);

  const fail = useCallback(
    async (code) => {
      postToHost("auth", { status: "rejected", reason: screenFor(code).reason });
      safeSet({ status: "error", errorCode: code, session: null });
      // The partner's name and colour for the error screen. Best effort: a failure here changes nothing.
      whiteLabelApi.fetchPartnerPublic(slug).then((branding) => safeSet({ branding })).catch(() => {});
    },
    [slug, safeSet]
  );

  const ready = useCallback(
    (session) => {
      forgetPendingToken(runtime);
      postToHost("auth", { status: "ok" });
      safeSet((prev) => ({ status: "ready", errorCode: "", session, branding: session.partner, version: prev.version + 1 }));
    },
    [runtime, safeSet]
  );

  const boot = useCallback(() => startBoot(runtime), [runtime]);

  useEffect(() => {
    mounted.current = true;
    postToHost("ready");
    boot().then(ready, (error) => fail(error.code || "unknown"));
    return () => {
      mounted.current = false;
    };
  }, [boot, ready, fail]);

  // A 401 on any white label call renews the session. If the session is really over, ask the host for a fresh link once.
  useEffect(() => {
    setWhiteLabelRefreshHandler(async () => {
      try {
        await runtime.manager.refresh();
      } catch (error) {
        const code = error.code || "unknown";
        if (!RECOVERABLE_WITH_HOST.has(code)) {
          if (code !== "network" && code !== "policy_unverified") await fail(code);
          throw error;
        }
        postToHost("auth", { status: "rejected", reason: "session_expired" });
        postToHost("token_request");
        const hostToken = await waitForHostToken(HOST_TOKEN_WAIT_MS);
        if (!hostToken) {
          await fail("session_ended");
          throw error;
        }
        try {
          ready(await runtime.manager.signIn(hostToken));
        } catch (signInError) {
          await fail(signInError.code || "unknown");
          throw signInError;
        }
      }
    });
    return () => setWhiteLabelRefreshHandler(null);
  }, [runtime, fail, ready]);

  const retry = useCallback(() => {
    resetBoot(runtime);
    safeSet({ status: "loading", errorCode: "" });
    boot().then(ready, (error) => fail(error.code || "unknown"));
  }, [runtime, boot, ready, fail, safeSet]);

  const close = useCallback((reason = "user") => {
    postToHost("close", { reason });
  }, []);

  const value = useMemo(() => ({ slug, ...state, retry, close }), [slug, state, retry, close]);
  return <WhiteLabelContext.Provider value={value}>{children}</WhiteLabelContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWhiteLabel() {
  const value = useContext(WhiteLabelContext);
  if (!value) throw new Error("useWhiteLabel must be used inside <WhiteLabelProvider>");
  return value;
}
